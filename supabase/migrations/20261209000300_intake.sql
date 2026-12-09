create table public.lead_enquiries (
  id uuid primary key default gen_random_uuid(), record_id uuid not null references public.crm_records(id),
  kind text not null check(kind in ('center','professional')), name text not null check(length(name) between 2 and 140),
  contact_person text not null check(length(contact_person) between 2 and 140), location text not null check(length(location) between 2 and 100),
  email text not null check(length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  phone text not null check(phone ~ '^\+[1-9][0-9]{7,14}$'), specialties text[] not null check(cardinality(specialties) between 1 and 17),
  availability text check(length(availability) between 2 and 160),
  consent_version text not null, received_at timestamptz not null default now(), fingerprint text not null,
  sent_at timestamptz, lease uuid, retry_at timestamptz not null default now(), attempts int not null default 0,
  check((kind='center' and availability is null) or (kind='professional' and availability is not null and cardinality(specialties)=1))
);
create index lead_record_history on public.lead_enquiries(record_id,received_at desc);
create index lead_retry on public.lead_enquiries(retry_at) where sent_at is null;
create index lead_duplicates on public.lead_enquiries(kind,email,received_at);
alter table public.lead_enquiries enable row level security;
revoke all on public.lead_enquiries from public,anon,authenticated;
grant select on public.lead_enquiries to authenticated;
create policy team_reads_leads on public.lead_enquiries for select to authenticated using ((select private.is_staff()));

create function public.capture_web_interest(p_kind text,p_name text,p_person text,p_location text,p_email text,p_phone text,
  p_specialties text[],p_availability text,p_consent boolean)
returns void language plpgsql security definer set search_path='' as $$
declare addr text:=lower(btrim(p_email)); specs text[]; fingerprint_value text; record_key uuid;
begin
  if p_consent is not true or p_kind is null or p_kind not in ('center','professional') then raise exception 'INVALID_INTAKE'; end if;
  select array_agg(distinct code order by code) into specs from unnest(p_specialties) code;
  if specs is null or exists(select 1 from unnest(specs) s where not exists(select 1 from public.specialties c where c.code=s)) then raise exception 'INVALID_INTAKE'; end if;
  perform pg_advisory_xact_lock(hashtextextended('crm:'||p_kind||':'||addr,0));
  fingerprint_value:=md5(lower(jsonb_build_array(btrim(p_name),btrim(p_person),btrim(p_location),p_phone,specs,btrim(p_availability))::text));
  if exists(select 1 from public.lead_enquiries where kind=p_kind and email=addr and fingerprint=fingerprint_value and received_at>now()-interval '7 days') then return; end if;
  if (select count(*) from public.lead_enquiries where kind=p_kind and email=addr and received_at>now()-interval '1 hour')>=5 then raise exception 'INTAKE_LIMIT'; end if;
  select d.id into record_key from private.crm_directory d where d.kind=p_kind and d.email=addr
    and (p_kind='professional' or lower(d.name)=lower(btrim(p_name)) or d.relationship='prospect')
    order by (lower(d.name)=lower(btrim(p_name))) desc,(d.relationship<>'prospect') desc,d.id limit 1;
  if record_key is null then
    insert into public.crm_records(prospect_type,prospect_name,contact_email,contact_name,contact_channel,contact_source,obtained_on)
      values(p_kind,btrim(p_name),addr,btrim(p_person),addr,'Formulario web de telemedicina',(now() at time zone 'America/Santiago')::date) returning id into record_key;
  end if;
  insert into public.lead_enquiries(record_id,kind,name,contact_person,location,email,phone,specialties,availability,consent_version,fingerprint)
    values(record_key,p_kind,btrim(p_name),btrim(p_person),btrim(p_location),addr,p_phone,specs,btrim(p_availability),'interes-2026-12',fingerprint_value);
  update public.crm_records set updated_at=now() where id=record_key;
  perform private.audit('crm',record_key,'web_interest_received');
  insert into public.notifications(recipient_id,kind) select id,'web_interest_received' from public.profiles where role in ('admin','commercial');
end $$;

create function public.claim_lead_emails(p_lease uuid,p_limit int) returns table(id uuid,record_id uuid)
language sql security definer set search_path='' as $$
  with batch as (select e.id from public.lead_enquiries e where sent_at is null and attempts<8 and retry_at<=now()
    order by received_at limit greatest(0,least(p_limit,20)) for update skip locked)
  update public.lead_enquiries e set attempts=e.attempts+1,retry_at=now()+interval '5 minutes',lease=p_lease
    from batch where batch.id=e.id returning e.id,e.record_id
$$;
create function public.finish_lead_email(p_id uuid,p_lease uuid,p_sent boolean) returns void language sql security definer set search_path='' as $$
  update public.lead_enquiries set sent_at=case when p_sent then now() end,lease=null,retry_at=now()+interval '5 minutes'*attempts
    where id=p_id and lease=p_lease and sent_at is null
$$;
create function public.retry_lead_notification(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  update public.lead_enquiries set retry_at=now(),attempts=0,lease=null where id=p_id and sent_at is null and (lease is null or retry_at<=now());
  if found then perform private.audit('enquiry',p_id,'lead_email_requeued'); end if;
end $$;
revoke all on function public.capture_web_interest(text,text,text,text,text,text,text[],text,boolean),public.claim_lead_emails(uuid,int),
  public.finish_lead_email(uuid,uuid,boolean), public.retry_lead_notification(uuid) from public,anon,authenticated;
grant execute on function public.capture_web_interest(text,text,text,text,text,text,text[],text,boolean),public.claim_lead_emails(uuid,int),
  public.finish_lead_email(uuid,uuid,boolean) to service_role;
grant execute on function public.retry_lead_notification(uuid) to authenticated;

