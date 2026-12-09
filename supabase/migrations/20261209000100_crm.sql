-- Preserve the identity of each CRM record, including activities collected before signup.
alter table public.crm_records drop constraint crm_records_check,
  add column prospect_type text check (prospect_type in ('center','professional')),
  add column prospect_name text check (length(btrim(prospect_name)) between 2 and 140),
  add column contact_email text check (contact_email = lower(btrim(contact_email)) and length(contact_email) <= 254
    and contact_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  add column contact_source text check (length(btrim(contact_source)) between 2 and 160),
  add column obtained_on date check (isfinite(obtained_on)),
  add constraint crm_record_subject check (
    (num_nonnulls(center_id, professional_id) = 1 and prospect_type is null)
    or (num_nonnulls(center_id, professional_id) = 0 and prospect_type is not null
      and num_nonnulls(prospect_name, contact_email, contact_source, obtained_on) = 4));
create unique index crm_prospect_email on public.crm_records(prospect_type,contact_email) where prospect_type is not null;

create view private.crm_directory as
select r.id, coalesce(c.name, p.full_name, r.prospect_name) as name,
  coalesce(r.prospect_type, case when c.id is not null then 'center' else 'professional' end) as kind,
  case when r.prospect_type is not null then 'prospect'
    when exists(select 1 from public.verifications v join public.professional_specialties s using(professional_id,specialty_code)
      where s.active and v.status='verified' and v.professional_id=r.professional_id) then 'verified'
    else 'registered' end as relationship,
  coalesce(c.business_email, lower(u.email), r.contact_email) as email, r.stage, r.assigned_to,
  coalesce(r.contact_source,'Registro en la plataforma') as source, r.obtained_on, r.updated_at,
  r.center_id, r.professional_id, r.contact_name, r.contact_channel, upcoming.body as next_action, upcoming.due_date
from public.crm_records r left join public.centers c on c.id=r.center_id
left join public.professional_profiles p on p.user_id=r.professional_id left join auth.users u on u.id=p.user_id
left join lateral (select a.body,a.due_date from public.crm_activities a where a.record_id=r.id and a.completed_at is null
  and a.due_date is not null order by a.due_date,a.created_at limit 1) upcoming on true;
revoke all on private.crm_directory from public, anon, authenticated;

create function public.crm_directory(p_stage text default null, p_search text default '', p_relationship text default null)
returns setof private.crm_directory language plpgsql stable security definer set search_path='' as $$
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  return query select d.* from private.crm_directory d where (p_stage is null or d.stage=p_stage)
    and (p_relationship is null or d.relationship=p_relationship)
    and (position(lower(coalesce(p_search,'')) in lower(concat_ws(' ', d.name,d.email)))>0 or coalesce(p_search,'')='')
    order by d.updated_at desc,d.id;
end $$;

create function public.import_crm_prospects(p_rows jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare item jsonb; addr text; v_kind text; inserted_id uuid; added integer:=0; skipped integer:=0; first_id uuid;
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 500 then raise exception 'INVALID_IMPORT'; end if;
  -- Stable ordering also serializes overlapping batches with different row order.
  for item in select value from jsonb_array_elements(p_rows) order by value->>'kind', lower(btrim(value->>'email')) loop
    addr:=lower(btrim(item->>'email')); v_kind:=item->>'kind';
    if v_kind is null or v_kind not in ('center','professional') or addr is null or length(addr)>254 or addr !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      or coalesce(length(btrim(item->>'name')),0) not between 2 and 140 or coalesce(length(btrim(item->>'source')),0) not between 2 and 160
      or item->>'obtained_on' is null or (item->>'obtained_on')::date > (now() at time zone 'America/Santiago')::date then raise exception 'INVALID_IMPORT'; end if;
    perform pg_advisory_xact_lock(hashtextextended('crm:'||v_kind||':'||addr,0));
    if exists(select 1 from private.crm_directory d where d.kind=v_kind and d.email=addr) then skipped:=skipped+1; continue; end if;
    insert into public.crm_records(prospect_type,prospect_name,contact_email,contact_name,contact_channel,contact_source,obtained_on,assigned_to)
      values(v_kind,btrim(item->>'name'),addr,btrim(item->>'name'),addr,btrim(item->>'source'),(item->>'obtained_on')::date,auth.uid())
      returning id into inserted_id;
    first_id:=coalesce(first_id,inserted_id); added:=added+1;
    perform private.audit('crm',inserted_id,'prospect_created');
  end loop;
  return jsonb_build_object('added',added,'duplicates',skipped,'first_id',first_id);
end $$;

create function private.link_registered_crm() returns trigger language plpgsql security definer set search_path='' as $$
declare addr text; kind text; candidate uuid;
begin
  if new.professional_id is not null then
    kind:='professional';
    select lower(email) into addr from auth.users where id=new.professional_id and email_confirmed_at is not null;
  elsif new.center_id is not null then
    kind:='center';
    select c.business_email into addr from public.centers c join public.center_members m on m.center_id=c.id and m.role='owner'
      join auth.users u on u.id=m.user_id and u.email_confirmed_at is not null and lower(u.email)=c.business_email where c.id=new.center_id;
  else return new; end if;
  if addr is null then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended('crm:'||kind||':'||addr,0));
  if exists(select 1 from public.crm_records where center_id=new.center_id or professional_id=new.professional_id) then return new; end if;
  select id into candidate from public.crm_records where prospect_type=kind and contact_email=addr for update;
  if candidate is not null then
    update public.crm_records set prospect_type=null,center_id=new.center_id,professional_id=new.professional_id,updated_at=now() where id=candidate;
    perform private.audit('crm',candidate,'prospect_registered');
    return null;
  end if;
  return new;
end $$;
create trigger crm_registration before insert on public.crm_records for each row execute function private.link_registered_crm();

revoke all on function private.link_registered_crm(), public.crm_directory(text,text,text), public.import_crm_prospects(jsonb) from public, anon, authenticated;
grant execute on function public.crm_directory(text,text,text), public.import_crm_prospects(jsonb) to authenticated;

