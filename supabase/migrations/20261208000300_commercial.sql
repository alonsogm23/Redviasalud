create function private.add_proposal_revision(p_proposal uuid, p_revision integer, p_terms jsonb) returns void
language sql set search_path = '' as $$
  insert into public.proposal_revisions (
    proposal_id, revision, offered_by, collaboration_kind, fee_clp, commission_kind, commission_value,
    center_share, professional_share, redvia_share, payment_terms, notes, start_date, end_date
  )
  select p_proposal, p_revision, (select auth.uid()), t.collaboration_kind, t.fee_clp, t.commission_kind, t.commission_value,
    t.center_share, t.professional_share, t.redvia_share, btrim(t.payment_terms), btrim(coalesce(t.notes, '')), t.start_date, t.end_date
  from jsonb_to_record(p_terms) as t(
    collaboration_kind text, fee_clp integer, commission_kind text, commission_value numeric,
    center_share numeric, professional_share numeric, redvia_share numeric,
    payment_terms text, notes text, start_date date, end_date date
  );
$$;

create function public.issue_proposal(p_introduction uuid, p_terms jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  opportunity public.opportunities;
  intro public.introductions;
  proposal public.proposals;
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select o.* into opportunity from public.opportunities o
    join public.introductions i on i.opportunity_id = o.id where i.id = p_introduction for update of o;
  if not found or opportunity.status <> 'open' then raise exception 'INVALID_TRANSITION'; end if;

  select * into intro from public.introductions where id = p_introduction for update;
  if intro.consented_at is null or intro.approved_at is null or intro.revoked_at is not null
     or not private.is_verified(intro.professional_id, opportunity.specialty_code) then raise exception 'CONSENT_REQUIRED'; end if;

  select * into proposal from public.proposals where introduction_id = p_introduction for update;
  if not found then
    insert into public.proposals (introduction_id) values (p_introduction) returning * into proposal;
  elsif proposal.status in ('rejected','withdrawn') then
    update public.proposals set status = 'sent', current_revision = current_revision + 1,
      center_accepted_at = null, professional_accepted_at = null, updated_at = now()
    where id = proposal.id returning * into proposal;
  else
    raise exception 'INVALID_TRANSITION';
  end if;
  perform private.add_proposal_revision(proposal.id, proposal.current_revision, p_terms);
  perform private.audit('proposal', proposal.id, 'proposal_sent');
  perform private.notify(intro.professional_id, 'proposal_sent');
  perform private.notify(m.user_id, 'proposal_sent') from public.center_members m where m.center_id = opportunity.center_id;
  return proposal.id;
end;
$$;

create function public.respond_to_proposal(p_id uuid, p_revision integer, p_response text, p_terms jsonb default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  opportunity public.opportunities;
  intro public.introductions;
  proposal public.proposals;
  center_editor boolean;
  professional_actor boolean;
  staff_actor boolean := private.is_staff();
  event_kind text;
  resulting_agreement uuid;
begin
  if not private.proposal_access(p_id) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select o.* into opportunity
  from public.opportunities o join public.introductions i on i.opportunity_id = o.id
  join public.proposals p on p.introduction_id = i.id where p.id = p_id for update of o;
  if not found then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select i.* into intro from public.introductions i join public.proposals p on p.introduction_id = i.id where p.id = p_id for update of i;
  select * into proposal from public.proposals where id = p_id for update;

  center_editor := private.center_access(opportunity.center_id, true);
  professional_actor := coalesce(intro.professional_id = actor and private.role_of() = 'professional', false);
  if not (center_editor or professional_actor or staff_actor) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if proposal.current_revision is distinct from p_revision then raise exception 'STALE_PROPOSAL'; end if;
  if proposal.status not in ('sent','negotiating') then raise exception 'INVALID_TRANSITION'; end if;

  if p_response in ('accept','counter') and (
    intro.approved_at is null or intro.revoked_at is not null or opportunity.status not in ('open','paused')
    or not private.is_verified(intro.professional_id, opportunity.specialty_code)
  ) then raise exception 'CONSENT_REQUIRED'; end if;

  if p_response = 'counter' then
    if p_terms is null then raise exception 'TERMS_REQUIRED'; end if;
    perform private.add_proposal_revision(p_id, p_revision + 1, p_terms);
    update public.proposals set current_revision = p_revision + 1, status = 'negotiating',
      center_accepted_at = null, professional_accepted_at = null, updated_at = now() where id = p_id;
    event_kind := 'proposal_countered';
  elsif p_response = 'accept' and (center_editor or professional_actor) then
    if (center_editor and proposal.center_accepted_at is not null) or (professional_actor and proposal.professional_accepted_at is not null) then return; end if;
    if center_editor then proposal.center_accepted_at := now(); end if;
    if professional_actor then proposal.professional_accepted_at := now(); end if;
    if proposal.center_accepted_at is not null and proposal.professional_accepted_at is not null then
      proposal.status := 'accepted';
      insert into public.agreements (proposal_id, revision) values (p_id, p_revision) returning id into resulting_agreement;
      perform private.audit('agreement', resulting_agreement, 'agreement_created');
    end if;
    update public.proposals set center_accepted_at = proposal.center_accepted_at,
      professional_accepted_at = proposal.professional_accepted_at, status = proposal.status, updated_at = now() where id = p_id;
    event_kind := case when proposal.status = 'accepted' then 'proposal_accepted' else 'proposal_party_accepted' end;
  elsif p_response = 'reject' and (center_editor or professional_actor) then
    update public.proposals set status = 'rejected', updated_at = now() where id = p_id;
    event_kind := 'proposal_rejected';
  elsif p_response = 'withdraw' and staff_actor then
    update public.proposals set status = 'withdrawn', updated_at = now() where id = p_id;
    event_kind := 'proposal_withdrawn';
  else
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  perform private.audit('proposal', p_id, event_kind);
  if intro.professional_id <> actor then perform private.notify(intro.professional_id, event_kind); end if;
  perform private.notify(m.user_id, event_kind) from public.center_members m where m.center_id = opportunity.center_id and m.user_id <> actor;
  if not staff_actor then perform private.notify(i.invited_by, event_kind) from public.introductions i where i.id = intro.id and i.invited_by <> actor; end if;
end;
$$;

create function public.proposal_contexts(p_ids uuid[] default null)
returns table (
  proposal_id uuid, opportunity_id uuid, center_id uuid, specialty_code text,
  center_name text, professional_name text, modality text, can_edit boolean, can_issue boolean
)
language sql stable security definer set search_path = '' as $$
  select p.id, o.id, c.id, o.specialty_code, c.name,
    case when private.is_staff() or i.professional_id = (select auth.uid()) or
      (i.approved_at is not null and i.consented_at is not null and i.revoked_at is null
       and private.is_verified(i.professional_id, o.specialty_code)) then u.full_name else null end,
    o.modality,
    private.is_staff() or i.professional_id = (select auth.uid()) or private.center_access(o.center_id, true),
    private.is_staff() and o.status = 'open' and i.approved_at is not null and i.consented_at is not null
      and i.revoked_at is null and private.is_verified(i.professional_id, o.specialty_code)
  from public.proposals p join public.introductions i on i.id = p.introduction_id
  join public.opportunities o on o.id = i.opportunity_id join public.centers c on c.id = o.center_id
  join public.professional_profiles u on u.user_id = i.professional_id
  where (p_ids is null or p.id = any(p_ids)) and private.proposal_access(p.id) order by p.updated_at desc limit 200;
$$;

create function public.proposal_timeline(p_id uuid) returns table (event text, occurred_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.event, a.occurred_at from public.audit_events a
  where a.entity = 'proposal' and a.entity_id = p_id and private.proposal_access(p_id)
  order by a.id desc limit 80;
$$;

create function public.transition_agreement(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  agreement public.agreements;
  terms public.proposal_revisions;
  intro public.introductions;
  center_key uuid;
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select * into agreement from public.agreements where id = p_id for update;
  if not found then raise exception 'INVALID_TRANSITION'; end if;
  select * into terms from public.proposal_revisions where proposal_id = agreement.proposal_id and revision = agreement.revision;
  if not coalesce(
    (agreement.status = 'pending_signature' and p_status = 'active'
     and (terms.end_date is null or terms.end_date >= (now() at time zone 'America/Santiago')::date)
     and exists (select 1 from public.agreement_documents where agreement_id = p_id))
    or (agreement.status = 'pending_signature' and p_status = 'canceled')
    or (agreement.status = 'active' and p_status in ('ended','canceled')), false
  ) then raise exception 'AGREEMENT_REQUIREMENTS'; end if;
  update public.agreements set status = p_status, activated_at = case when p_status = 'active' then now() else activated_at end where id = p_id;
  perform private.audit('agreement', p_id, 'agreement_' || p_status);
  select i.* into intro from public.introductions i join public.proposals p on p.introduction_id = i.id where p.id = agreement.proposal_id;
  select center_id into center_key from public.opportunities where id = intro.opportunity_id;
  perform private.notify(intro.professional_id, 'agreement_' || p_status);
  perform private.notify(m.user_id, 'agreement_' || p_status) from public.center_members m where m.center_id = center_key;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('agreements', 'agreements', false, 3670016, array['application/pdf']);

create function private.storage_agreement(p_name text) returns uuid
language sql immutable set search_path = '' as $$
  select case when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$'
    then split_part(p_name, '/', 1)::uuid else null end;
$$;
grant execute on function private.storage_agreement(text) to authenticated;

create policy agreement_object_read on storage.objects for select to authenticated using (
  bucket_id = 'agreements' and (
    ((select private.is_staff()) and private.agreement_access(private.storage_agreement(name))) or
    exists (select 1 from public.agreement_documents d where d.object_path = name and private.agreement_access(d.agreement_id))
  )
);
create policy agreement_object_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'agreements' and (select private.is_staff()) and private.agreement_access(private.storage_agreement(name))
);
create policy agreement_orphan_remove on storage.objects for delete to authenticated using (
  bucket_id = 'agreements' and (select private.is_staff()) and owner_id = (select auth.uid())::text
  and not exists (select 1 from public.agreement_documents d where d.object_path = name)
);

create function public.attach_agreement_document(p_agreement uuid, p_path text, p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare document uuid;
begin
  if not private.is_staff() or private.storage_agreement(p_path) is distinct from p_agreement or p_agreement is null then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not exists (
    select 1 from storage.objects where bucket_id = 'agreements' and name = p_path and owner_id = (select auth.uid())::text
      and metadata->>'mimetype' = 'application/pdf'
  ) then raise exception 'FILE_REQUIRED'; end if;
  insert into public.agreement_documents (agreement_id, object_path, name, uploaded_by)
  values (p_agreement, p_path, btrim(p_name), (select auth.uid())) returning id into document;
  perform private.audit('agreement', p_agreement, 'agreement_document_added');
  return document;
end;
$$;

create function public.list_staff() returns table (id uuid, display_name text, role text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, p.role from public.profiles p where p.role in ('admin','commercial') and private.is_staff()
  order by p.display_name limit 100;
$$;

create function public.update_crm(p_id uuid, p_stage text, p_owner uuid, p_name text, p_contact text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() or (p_owner is not null and not exists (
    select 1 from public.profiles where id = p_owner and role in ('admin','commercial')
  )) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  update public.crm_records set stage = p_stage, assigned_to = p_owner, contact_name = btrim(p_name), contact_channel = btrim(p_contact), updated_at = now()
  where id = p_id;
  if not found then raise exception 'INVALID_TRANSITION'; end if;
  perform private.audit('crm', p_id, 'crm_updated');
end;
$$;

create function public.add_crm_activity(p_id uuid, p_kind text, p_body text, p_due date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  insert into public.crm_activities (record_id, author_id, kind, body, due_date)
  values (p_id, (select auth.uid()), p_kind, btrim(p_body), p_due);
  perform private.audit('crm', p_id, 'crm_activity_added');
end;
$$;

create function public.complete_crm_activity(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare crm uuid;
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  update public.crm_activities set completed_at = now() where id = p_id and completed_at is null returning record_id into crm;
  if found then perform private.audit('crm', crm, 'crm_activity_completed'); end if;
end;
$$;

create function public.update_contact(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  update public.contact_messages set status = p_status where id = p_id;
  if found then perform private.audit('contact', p_id, 'contact_' || p_status); end if;
end;
$$;

create function public.save_content(p_slug text, p_title text, p_summary text, p_body text, p_published boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  insert into public.content_pages (slug, title, summary, body, published)
  values (p_slug, btrim(p_title), btrim(p_summary), btrim(p_body), p_published)
  on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body,
    published = excluded.published, updated_at = now();
  perform private.audit('content', md5(p_slug)::uuid, 'content_saved');
end;
$$;

create function public.business_metrics() returns table (
  centers bigint, active_centers bigint, professionals bigint, verified_professionals bigint,
  requests bigint, open_requests bigint, proposals bigint, accepted_proposals bigint, active_agreements bigint
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  return query
    select (select count(*) from public.centers),
      (select count(distinct r.center_id) from public.crm_records r where r.stage = 'active'),
      (select count(*) from public.professional_profiles),
      (select count(distinct v.professional_id) from public.verifications v join public.professional_specialties s using (professional_id, specialty_code) where v.status = 'verified' and s.active),
      (select count(*) from public.opportunities where status <> 'draft'),
      (select count(*) from public.opportunities where status = 'open'),
      (select count(*) from public.proposals),
      (select count(*) from public.proposals where status = 'accepted'),
      (select count(*) from public.agreements a join public.proposal_revisions r on r.proposal_id = a.proposal_id and r.revision = a.revision
       where a.status = 'active' and (now() at time zone 'America/Santiago')::date between r.start_date and coalesce(r.end_date, 'infinity'::date));
end;
$$;

create function public.receive_contact(p_name text, p_email text, p_topic text, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
declare message_id uuid;
begin
  insert into public.contact_messages (name, email, topic, message)
  values (btrim(p_name), lower(btrim(p_email)), p_topic, btrim(p_message)) returning id into message_id;
  perform private.audit('contact', message_id, 'contact_received');
  perform private.notify(p.id, 'contact_received') from public.profiles p where p.role in ('admin','commercial');
end;
$$;

create function public.claim_notification_emails(p_lease uuid, p_limit integer default 30)
returns table (notification_id uuid, email text, kind text)
language plpgsql security definer set search_path = '' as $$
begin
  update private.notification_outbox q set abandoned_at = now()
  where q.sent_at is null and q.abandoned_at is null and (q.leased_until is null or q.leased_until < now()) and (
    q.attempts >= 6 or not exists (
      select 1 from public.notifications n join public.profiles p on p.id = n.recipient_id
      join auth.users u on u.id = n.recipient_id
      where n.id = q.notification_id and p.email_notifications and u.email_confirmed_at is not null and u.email is not null
    )
  );
  return query
    with candidates as (
      select q.notification_id as id from private.notification_outbox q
      where q.available_at <= now() and q.sent_at is null and q.abandoned_at is null and q.attempts < 6
        and (q.leased_until is null or q.leased_until < now())
      order by q.available_at limit least(greatest(coalesce(p_limit, 30), 1), 50) for update skip locked
    ), claimed as (
      update private.notification_outbox q set attempts = q.attempts + 1, lease_id = p_lease, leased_until = now() + interval '10 minutes'
      from candidates c where q.notification_id = c.id returning q.notification_id as id
    )
    select c.id, u.email::text, n.kind from claimed c join public.notifications n on n.id = c.id
    join auth.users u on u.id = n.recipient_id;
end;
$$;

create function public.finish_notification_email(p_id uuid, p_lease uuid, p_sent boolean) returns void
language sql security definer set search_path = '' as $$
  update private.notification_outbox set
    sent_at = case when p_sent then now() else null end,
    available_at = now() + interval '10 minutes' * attempts, leased_until = null, lease_id = null
  where notification_id = p_id and lease_id = p_lease and sent_at is null and abandoned_at is null;
$$;

do $$
declare api record;
begin
  for api in
    select p.oid::regprocedure as signature, p.proname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
      and p.proname = any(array['issue_proposal','respond_to_proposal','proposal_contexts','proposal_timeline','transition_agreement',
        'attach_agreement_document','list_staff','update_crm','add_crm_activity','complete_crm_activity','update_contact',
        'save_content','business_metrics','receive_contact','claim_notification_emails','finish_notification_email'])
  loop
    execute format('revoke all on function %s from public, anon, authenticated', api.signature);
    if api.proname in ('receive_contact','claim_notification_emails','finish_notification_email') then
      execute format('grant execute on function %s to service_role', api.signature);
    else
      execute format('grant execute on function %s to authenticated', api.signature);
    end if;
  end loop;
end;
$$;
