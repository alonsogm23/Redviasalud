create function private.audit(p_entity text, p_id uuid, p_event text) returns void
language sql set search_path = '' as $$
  insert into public.audit_events (actor_id, entity, entity_id, event)
  values ((select auth.uid()), p_entity, p_id, p_event);
$$;

create function private.notify(p_recipient uuid, p_kind text) returns void
language plpgsql set search_path = '' as $$
declare
  notification uuid;
begin
  insert into public.notifications (recipient_id, kind)
  values (p_recipient, p_kind) returning id into notification;
  insert into private.notification_outbox (notification_id)
  select notification
  from public.profiles where id = p_recipient and email_notifications;
end;
$$;

create function public.save_preferences(p_email_notifications boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email_notifications = p_email_notifications where id = (select auth.uid());
  if not found then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
end;
$$;

create function public.mark_notifications_read() returns void
language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now() where recipient_id = (select auth.uid()) and read_at is null;
$$;

create function public.save_professional(
  p_full_name text, p_region public.region_code, p_commune text, p_modalities public.modality_list,
  p_availability public.slot_list, p_preferences public.collaboration_list, p_years smallint,
  p_bio text, p_discoverable boolean, p_specialties text[]
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  prior_name text;
begin
  if private.role_of() is distinct from 'professional' then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if coalesce(cardinality(p_specialties), 0) not between 1 and 12 then raise exception 'SPECIALTIES_REQUIRED'; end if;
  perform 1 from public.profiles where id = actor for update;
  select full_name into prior_name from public.professional_profiles where user_id = actor;

  insert into public.professional_profiles (user_id, full_name, region, commune, modalities, availability, preferences, years_experience, bio, discoverable)
  values (actor, btrim(p_full_name), p_region, btrim(p_commune), p_modalities, p_availability, p_preferences, p_years, btrim(p_bio), p_discoverable)
  on conflict (user_id) do update set full_name = excluded.full_name, region = excluded.region, commune = excluded.commune,
    modalities = excluded.modalities, availability = excluded.availability, preferences = excluded.preferences,
    years_experience = excluded.years_experience, bio = excluded.bio, discoverable = excluded.discoverable, updated_at = now();

  update public.profiles set display_name = btrim(p_full_name) where id = actor;
  update public.professional_specialties set active = false where professional_id = actor and not (specialty_code = any(p_specialties));
  insert into public.professional_specialties (professional_id, specialty_code)
  select actor, code from (select distinct unnest(p_specialties) as code) s
  on conflict (professional_id, specialty_code) do update set active = true;
  if prior_name is not null and prior_name <> btrim(p_full_name) then
    update public.verifications set status = 'pending', checked_at = null, checked_by = null, review_note = null, submitted_at = now()
    where professional_id = actor;
  end if;
  insert into public.crm_records (professional_id) values (actor) on conflict (professional_id) do nothing;
  perform private.audit('professional', actor, 'profile_saved');
end;
$$;

create function public.request_verification(p_specialty text, p_registry_number text) returns void
language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid());
begin
  if private.role_of() is distinct from 'professional' then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  perform 1 from public.profiles where id = actor for update;
  if not exists (
    select 1 from public.professional_specialties where professional_id = actor and specialty_code = p_specialty and active
  ) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;

  insert into public.verifications (professional_id, specialty_code, registry_number)
  values (actor, p_specialty, btrim(p_registry_number))
  on conflict (professional_id, specialty_code) do update
  set registry_number = excluded.registry_number, status = 'pending', submitted_at = now(),
      checked_by = null, checked_at = null, review_note = null
  where public.verifications.status in ('rejected','revoked') or public.verifications.registry_number <> excluded.registry_number;
  if found then perform private.audit('professional', actor, 'verification_requested'); end if;
end;
$$;

create function public.review_verification(p_professional uuid, p_specialty text, p_submission timestamptz, p_status text, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_status not in ('verified','rejected','revoked') or coalesce(char_length(btrim(p_note)), 0) < 8 then
    raise exception 'REVIEW_EVIDENCE_REQUIRED';
  end if;
  perform 1 from public.profiles where id = p_professional for update;
  update public.verifications v set
    status = p_status, checked_at = now(), checked_by = (select auth.uid()), review_note = btrim(p_note)
  where v.professional_id = p_professional and v.specialty_code = p_specialty and v.submitted_at = p_submission
    and ((p_status in ('verified','rejected') and v.status = 'pending') or (p_status = 'revoked' and v.status = 'verified'))
    and exists (select 1 from public.professional_specialties s where s.professional_id = p_professional and s.specialty_code = p_specialty and s.active);
  if not found then raise exception 'INVALID_TRANSITION'; end if;
  perform private.audit('professional', p_professional, 'verification_' || p_status);
  perform private.notify(p_professional, 'verification_' || p_status);
end;
$$;

create function public.save_center(
  p_id uuid, p_name text, p_region public.region_code, p_commune text, p_modalities public.modality_list,
  p_email text, p_description text, p_specialties text[]
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare center_key uuid := p_id;
begin
  if private.role_of() is distinct from 'center' then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if coalesce(cardinality(p_specialties), 0) > 17 then raise exception 'TOO_MANY_SPECIALTIES'; end if;
  if center_key is null then
    insert into public.centers (name, region, commune, modalities, business_email, description)
    values (btrim(p_name), p_region, btrim(p_commune), p_modalities, lower(btrim(p_email)), btrim(p_description))
    returning id into center_key;
    insert into public.center_members (center_id, user_id, role) values (center_key, (select auth.uid()), 'owner');
    insert into public.crm_records (center_id) values (center_key);
  else
    if not private.center_access(center_key, true) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
    update public.centers set name = btrim(p_name), region = p_region, commune = btrim(p_commune), modalities = p_modalities,
      business_email = lower(btrim(p_email)), description = btrim(p_description), updated_at = now()
    where id = center_key;
  end if;
  delete from public.center_specialties where center_id = center_key;
  insert into public.center_specialties (center_id, specialty_code)
  select center_key, code from (select distinct unnest(p_specialties) as code) s;
  perform private.audit('center', center_key, 'center_saved');
  return center_key;
end;
$$;

create function public.invite_center_member(p_center uuid, p_email text, p_access text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  invitation uuid;
  target text := lower(btrim(p_email));
begin
  if not private.center_owner(p_center) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  perform 1 from public.centers where id = p_center for update;
  if exists (
    select 1 from public.center_members m join auth.users u on u.id = m.user_id
    where m.center_id = p_center and lower(u.email) = target
  ) then raise exception 'ALREADY_MEMBER'; end if;
  update public.center_invitations set revoked_at = now()
    where center_id = p_center and email = target and accepted_at is null and revoked_at is null;
  insert into public.center_invitations (center_id, email, access_role, invited_by)
  values (p_center, target, p_access, (select auth.uid())) returning id into invitation;
  perform private.audit('center', p_center, 'team_invited');
  return invitation;
end;
$$;

create function public.my_center_invitations() returns table (id uuid, center_name text, access_role text, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.id, c.name, i.access_role, i.expires_at from public.center_invitations i
  join public.centers c on c.id = i.center_id
  join auth.users u on u.id = (select auth.uid()) and lower(u.email) = i.email and u.email_confirmed_at is not null
  where private.role_of() = 'center' and i.accepted_at is null and i.revoked_at is null and i.expires_at > now()
  order by i.created_at desc limit 100;
$$;

create function public.accept_center_invitation(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare invitation public.center_invitations;
begin
  if private.role_of() is distinct from 'center' then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select i.* into invitation from public.center_invitations i
  join auth.users u on u.id = (select auth.uid()) and lower(u.email) = i.email and u.email_confirmed_at is not null
  where i.id = p_id and i.accepted_at is null and i.revoked_at is null and i.expires_at > now() for update of i;
  if not found then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  insert into public.center_members (center_id, user_id, role)
  values (invitation.center_id, (select auth.uid()), invitation.access_role)
  on conflict (center_id, user_id) do nothing;
  update public.center_invitations set accepted_at = now() where id = p_id;
  perform private.audit('center', invitation.center_id, 'team_joined');
end;
$$;

create function public.revoke_center_invitation(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare center_key uuid;
begin
  update public.center_invitations set revoked_at = now()
  where id = p_id and private.center_owner(center_id) and accepted_at is null and revoked_at is null
  returning center_id into center_key;
  if not found then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  perform private.audit('center', center_key, 'team_invitation_revoked');
end;
$$;

create function public.center_roster(p_center uuid)
returns table (user_id uuid, display_name text, role text, joined_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.user_id, p.display_name, m.role, m.joined_at
  from public.center_members m join public.profiles p on p.id = m.user_id
  where m.center_id = p_center and private.center_owner(p_center)
  order by m.joined_at limit 100;
$$;

create function public.manage_center_member(p_center uuid, p_user uuid, p_access text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.center_owner(p_center) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_access = 'remove' then
    delete from public.center_members where center_id = p_center and user_id = p_user and role <> 'owner';
  else
    if coalesce(p_access, '') not in ('editor','viewer') then raise exception 'INVALID_TRANSITION'; end if;
    update public.center_members set role = p_access where center_id = p_center and user_id = p_user and role <> 'owner';
  end if;
  if not found then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  perform private.audit('center', p_center, 'team_access_changed');
end;
$$;

create function public.save_opportunity(
  p_id uuid, p_center uuid, p_title text, p_specialty text, p_modality text, p_schedule public.slot_list,
  p_min_experience smallint, p_kind text, p_description text, p_requirements text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  center_row public.centers;
  opportunity_key uuid;
begin
  if not private.center_access(p_center, true) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select * into center_row from public.centers where id = p_center;
  if p_id is null then
    insert into public.opportunities (center_id, title, specialty_code, modality, region, commune, schedule, min_experience, collaboration_kind, description, requirements)
    values (p_center, btrim(p_title), p_specialty, p_modality, center_row.region, center_row.commune,
      p_schedule, p_min_experience, p_kind, btrim(p_description), btrim(p_requirements))
    returning id into opportunity_key;
  else
    update public.opportunities set title = btrim(p_title), specialty_code = p_specialty, modality = p_modality,
      region = center_row.region, commune = center_row.commune, schedule = p_schedule, min_experience = p_min_experience,
      collaboration_kind = p_kind, description = btrim(p_description), requirements = btrim(p_requirements), updated_at = now()
    where id = p_id and center_id = p_center and status = 'draft' returning id into opportunity_key;
    if not found then raise exception 'INVALID_TRANSITION'; end if;
  end if;
  perform private.audit('opportunity', opportunity_key, 'opportunity_saved');
  return opportunity_key;
end;
$$;

create function public.transition_opportunity(p_id uuid, p_status text, p_summary text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare opportunity public.opportunities;
begin
  select * into opportunity from public.opportunities where id = p_id for update;
  if not found or not (private.is_staff() or private.center_access(opportunity.center_id, true)) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not coalesce(
    (opportunity.status = 'draft' and p_status = 'submitted' and private.center_access(opportunity.center_id, true))
    or (opportunity.status = 'submitted' and p_status = 'draft' and private.is_staff())
    or (opportunity.status in ('submitted','paused','open') and p_status = 'open' and private.is_staff())
    or (opportunity.status = 'open' and p_status = 'paused')
    or (opportunity.status <> 'closed' and p_status = 'closed'
        and not exists (select 1 from public.proposals p join public.introductions i on i.id = p.introduction_id
                        where i.opportunity_id = p_id and p.status in ('sent','negotiating'))), false
  ) then raise exception 'INVALID_TRANSITION'; end if;
  update public.opportunities set status = p_status,
    public_summary = case when p_status = 'open' then nullif(btrim(p_summary), '') else null end, updated_at = now()
  where id = p_id;
  perform private.audit('opportunity', p_id, 'opportunity_' || p_status);
  if p_status in ('open','draft') and opportunity.status = 'submitted' then
    perform private.notify(m.user_id, 'opportunity_' || p_status) from public.center_members m where m.center_id = opportunity.center_id;
  end if;
end;
$$;

create function public.published_opportunities(p_search text default '', p_specialty text default null, p_region text default null)
returns table (id uuid, specialty_code text, modality text, region text, commune text, summary text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.specialty_code, o.modality, o.region::text, o.commune, o.public_summary
  from public.opportunities o join public.specialties s on s.code = o.specialty_code
  where o.status = 'open' and o.public_summary is not null
    and (p_specialty is null or o.specialty_code = p_specialty) and (p_region is null or o.region = p_region)
    and (nullif(btrim(p_search), '') is null or position(lower(left(btrim(p_search), 100)) in lower(s.name || ' ' || o.commune || ' ' || o.public_summary)) > 0)
  order by o.created_at desc limit 50;
$$;

create function private.is_verified(p_user uuid, p_specialty text) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.professional_specialties s join public.verifications v using (professional_id, specialty_code)
    where s.professional_id = p_user and s.specialty_code = p_specialty and s.active and v.status = 'verified'
  );
$$;

create function private.match_candidates(p_opportunity uuid, p_professional uuid default null)
returns table (
  professional_id uuid, full_name text, commune text, region text, years_experience smallint, verified boolean,
  same_commune boolean, same_region boolean, schedule_fit boolean, preference_fit boolean, score integer
)
language sql stable set search_path = '' as $$
  with fit as (
    select p.user_id, p.full_name, p.commune, p.region::text, p.years_experience,
      coalesce(v.status = 'verified', false) as verified,
      p.region = o.region and translate(lower(p.commune), 'áéíóúüñ', 'aeiouun') = translate(lower(o.commune), 'áéíóúüñ', 'aeiouun') as same_commune,
      p.region = o.region as same_region,
      cardinality(o.schedule) = 0 or p.availability && o.schedule as schedule_fit,
      cardinality(p.preferences) = 0 or o.collaboration_kind = any(p.preferences) as preference_fit
    from public.opportunities o
    join public.professional_specialties s on s.specialty_code = o.specialty_code and s.active
    join public.professional_profiles p on p.user_id = s.professional_id
    left join public.verifications v on v.professional_id = p.user_id and v.specialty_code = s.specialty_code
    where o.id = p_opportunity and o.status = 'open' and p.discoverable
      and (p_professional is null or p.user_id = p_professional) and o.modality = any(p.modalities)
      and (o.modality = 'telemedicina' or p.region = o.region) and p.years_experience >= o.min_experience
  )
  select fit.*, 20 + 30 * verified::integer + 10 * same_commune::integer + 10 * same_region::integer
    + 20 * schedule_fit::integer + 10 * preference_fit::integer
  from fit where schedule_fit and preference_fit;
$$;

create function public.opportunity_matches(p_opportunity uuid)
returns table (
  professional_id uuid, full_name text, commune text, region text, years_experience smallint, verified boolean,
  same_commune boolean, same_region boolean, schedule_fit boolean, preference_fit boolean, score integer,
  interested boolean, introduction_id uuid, consented_at timestamptz, approved_at timestamptz, revoked_at timestamptz, proposal_id uuid
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  return query
    select m.*, x.professional_id is not null, i.id, i.consented_at, i.approved_at, i.revoked_at, p.id
    from private.match_candidates(p_opportunity) m
    left join public.interests x on x.opportunity_id = p_opportunity and x.professional_id = m.professional_id
    left join public.introductions i on i.opportunity_id = p_opportunity and i.professional_id = m.professional_id
    left join public.proposals p on p.introduction_id = i.id
    order by m.score desc, (x.professional_id is not null) desc, m.full_name limit 100;
end;
$$;

create function public.compatible_opportunities()
returns table (
  id uuid, specialty_code text, modality text, region text, commune text, summary text,
  schedule text[], collaboration_kind text, min_experience smallint, score integer, interested boolean
)
language sql stable security definer set search_path = '' as $$
  select o.id, o.specialty_code, o.modality, o.region::text, o.commune, o.public_summary,
    o.schedule::text[], o.collaboration_kind, o.min_experience, m.score, x.professional_id is not null
  from public.opportunities o
  join public.professional_specialties s on s.professional_id = (select auth.uid()) and s.specialty_code = o.specialty_code and s.active
  cross join lateral private.match_candidates(o.id, (select auth.uid())) m
  left join public.interests x on x.opportunity_id = o.id and x.professional_id = (select auth.uid())
  where private.role_of() = 'professional' and o.status = 'open'
  order by m.score desc, o.created_at desc limit 100;
$$;

create function public.set_interest(p_opportunity uuid, p_interested boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid());
begin
  if private.role_of() is distinct from 'professional' then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_interested then
    if not exists (select 1 from private.match_candidates(p_opportunity, actor)) then raise exception 'INCOMPATIBLE'; end if;
    insert into public.interests (opportunity_id, professional_id) values (p_opportunity, actor) on conflict do nothing;
    if found then perform private.audit('opportunity', p_opportunity, 'interest_registered'); end if;
  else
    delete from public.interests where opportunity_id = p_opportunity and professional_id = actor;
    if found then perform private.audit('opportunity', p_opportunity, 'interest_removed'); end if;
  end if;
end;
$$;

create function public.invite_professional(p_opportunity uuid, p_professional uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare introduction uuid;
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  perform 1 from public.opportunities where id = p_opportunity for update;
  if not exists (select 1 from private.match_candidates(p_opportunity, p_professional) where verified) then
    raise exception 'INCOMPATIBLE';
  end if;
  insert into public.introductions (opportunity_id, professional_id, invited_by)
  values (p_opportunity, p_professional, (select auth.uid()))
  on conflict (opportunity_id, professional_id) do nothing returning id into introduction;
  if introduction is not null then
    perform private.audit('opportunity', p_opportunity, 'professional_invited');
    perform private.notify(p_professional, 'professional_invited');
  else
    select id into introduction from public.introductions where opportunity_id = p_opportunity and professional_id = p_professional;
  end if;
  return introduction;
end;
$$;

create function public.my_introductions() returns table (
  id uuid, opportunity_id uuid, organization text, specialty_code text, modality text, commune text,
  status text, consented_at timestamptz, approved_at timestamptz, revoked_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select i.id, i.opportunity_id, c.name, o.specialty_code, o.modality, o.commune, o.status, i.consented_at, i.approved_at, i.revoked_at
  from public.introductions i join public.opportunities o on o.id = i.opportunity_id
  join public.centers c on c.id = o.center_id
  where i.professional_id = (select auth.uid()) order by i.created_at desc limit 100;
$$;

create function public.set_introduction_consent(p_id uuid, p_allow boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  intro public.introductions;
  opportunity_status text;
  proposal_key uuid;
begin
  select o.status into opportunity_status from public.opportunities o
  join public.introductions i on i.opportunity_id = o.id where i.id = p_id and i.professional_id = (select auth.uid()) for update of o;
  if not found then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select * into intro from public.introductions where id = p_id for update;
  if p_allow is true then
    if opportunity_status <> 'open' then raise exception 'INVALID_TRANSITION'; end if;
    if intro.consented_at is not null and intro.revoked_at is null then return; end if;
    update public.introductions set consented_at = now(), approved_at = null, revoked_at = null where id = p_id;
    perform private.audit('introduction', p_id, 'consent_granted');
  elsif p_allow is false and intro.consented_at is not null and intro.revoked_at is null then
    update public.introductions set revoked_at = now(), approved_at = null where id = p_id;
    update public.proposals set status = 'withdrawn', updated_at = now()
    where introduction_id = p_id and status in ('sent','negotiating') returning id into proposal_key;
    if proposal_key is not null then perform private.audit('proposal', proposal_key, 'proposal_withdrawn'); end if;
    perform private.audit('introduction', p_id, 'consent_revoked');
  end if;
end;
$$;

create function public.approve_introduction(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  opportunity public.opportunities;
  professional uuid;
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select o.* into opportunity from public.opportunities o join public.introductions i on i.opportunity_id = o.id where i.id = p_id for update of o;
  if not found or opportunity.status <> 'open' then raise exception 'INVALID_TRANSITION'; end if;
  update public.introductions set approved_at = now()
    where id = p_id and consented_at is not null and revoked_at is null and approved_at is null
      and private.is_verified(professional_id, opportunity.specialty_code)
    returning professional_id into professional;
  if not found then raise exception 'CONSENT_REQUIRED'; end if;
  perform private.audit('introduction', p_id, 'introduction_approved');
  perform private.notify(professional, 'introduction_approved');
  perform private.notify(m.user_id, 'introduction_approved') from public.center_members m where m.center_id = opportunity.center_id;
end;
$$;

create function public.shared_profiles(p_center uuid)
returns table (
  introduction_id uuid, opportunity_id uuid, title text, full_name text, specialty_code text,
  region text, commune text, years_experience smallint, approved_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select i.id, o.id, o.title, p.full_name, o.specialty_code, p.region::text, p.commune, p.years_experience, i.approved_at
  from public.introductions i join public.opportunities o on o.id = i.opportunity_id
  join public.professional_profiles p on p.user_id = i.professional_id
  where o.center_id = p_center and private.center_access(p_center) and o.status in ('open','paused')
    and i.approved_at is not null and i.consented_at is not null and i.revoked_at is null
    and private.is_verified(i.professional_id, o.specialty_code)
  order by i.approved_at desc limit 100;
$$;

create function public.opportunity_timeline(p_id uuid)
returns table (event text, occurred_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.event, a.occurred_at from public.audit_events a join public.opportunities o on o.id = a.entity_id
  where a.entity = 'opportunity' and o.id = p_id
    and (private.is_staff() or (private.center_access(o.center_id) and a.event like 'opportunity\_%'))
  order by a.id desc limit 80;
$$;

do $$
declare api record;
begin
  for api in
    select p.oid::regprocedure as signature, p.proname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
      and p.proname = any(array['save_preferences','mark_notifications_read','save_professional','request_verification',
      'review_verification','save_center','invite_center_member','my_center_invitations','accept_center_invitation','revoke_center_invitation',
      'center_roster','manage_center_member','save_opportunity','transition_opportunity','published_opportunities','opportunity_matches',
      'compatible_opportunities','set_interest','invite_professional','my_introductions','set_introduction_consent','approve_introduction',
      'shared_profiles','opportunity_timeline'])
  loop
    execute format('revoke all on function %s from public, anon, authenticated', api.signature);
    execute format('grant execute on function %s to authenticated', api.signature);
    if api.proname = 'published_opportunities' then execute format('grant execute on function %s to anon', api.signature); end if;
  end loop;
end;
$$;
