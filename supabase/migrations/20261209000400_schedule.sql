alter table public.proposal_revisions add column schedule public.slot_list;
-- Old signatures and historic revisions stay valid. Only an explicit proposed block becomes an agreed block.
create or replace function private.add_proposal_revision(p_proposal uuid, p_revision integer, p_terms jsonb) returns void
language sql set search_path = '' as $$
  insert into public.proposal_revisions (
    proposal_id, revision, offered_by, collaboration_kind, fee_clp, commission_kind, commission_value,
    center_share, professional_share, redvia_share, payment_terms, notes, start_date, end_date, schedule
  )
  select p_proposal, p_revision, (select auth.uid()), t.collaboration_kind, t.fee_clp, t.commission_kind, t.commission_value,
    t.center_share, t.professional_share, t.redvia_share, btrim(t.payment_terms), btrim(coalesce(t.notes, '')), t.start_date, t.end_date,
    case when p_terms ? 'schedule' then array(select jsonb_array_elements_text(p_terms->'schedule'))
      else (select previous.schedule from public.proposal_revisions previous where previous.proposal_id=p_proposal and previous.revision=p_revision-1) end
  from jsonb_to_record(p_terms) as t(
    collaboration_kind text, fee_clp integer, commission_kind text, commission_value numeric,
    center_share numeric, professional_share numeric, redvia_share numeric,
    payment_terms text, notes text, start_date date, end_date date
  );
$$;

create function public.agreed_online_blocks() returns table(agreement_id uuid,center_name text,specialty_code text,schedule text[],start_date date,end_date date)
language sql stable security definer set search_path='' as $$
  select a.id,c.name,o.specialty_code,r.schedule::text[],r.start_date,r.end_date from public.agreements a
    join public.proposal_revisions r on (r.proposal_id,r.revision)=(a.proposal_id,a.revision)
    join public.proposals p on p.id=a.proposal_id join public.introductions i on i.id=p.introduction_id
    join public.opportunities o on o.id=i.opportunity_id join public.centers c on c.id=o.center_id
    where a.status='active' and o.modality='telemedicina' and private.proposal_access(a.proposal_id)
      and (r.end_date is null or r.end_date>=(now() at time zone 'America/Santiago')::date)
    order by r.start_date,c.name,a.id
$$;
create function public.save_weekly_availability(p_slots public.slot_list) returns void language plpgsql security definer set search_path='' as $$
begin
  if private.role_of() is distinct from 'professional' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  perform 1 from public.profiles where id=auth.uid() for update;
  update public.professional_profiles set availability=p_slots,updated_at=now() where user_id=auth.uid();
  if not found then raise exception 'PROFILE_REQUIRED'; end if;
  perform private.audit('professional',auth.uid(),'availability_updated');
end $$;
create function public.update_professional_details(p_full_name text,p_region public.region_code,p_commune text,p_modalities public.modality_list,
  p_preferences public.collaboration_list,p_years smallint,p_bio text,p_discoverable boolean,p_specialties text[])
returns void language plpgsql security definer set search_path='' as $$
declare slots public.slot_list;
begin
  perform 1 from public.profiles where id=auth.uid() for update;
  select availability into slots from public.professional_profiles where user_id=auth.uid();
  perform public.save_professional(p_full_name,p_region,p_commune,p_modalities,coalesce(slots,'{}'),p_preferences,p_years,p_bio,p_discoverable,p_specialties);
end $$;
revoke all on function private.add_proposal_revision(uuid,integer,jsonb),public.agreed_online_blocks(),
  public.save_weekly_availability(public.slot_list),public.update_professional_details(text,public.region_code,text,public.modality_list,public.collaboration_list,smallint,text,boolean,text[])
  from public,anon,authenticated;
grant execute on function public.agreed_online_blocks(),public.save_weekly_availability(public.slot_list),
  public.update_professional_details(text,public.region_code,text,public.modality_list,public.collaboration_list,smallint,text,boolean,text[]) to authenticated;

