-- Keep the existing staff-only RLS and the original CRM identifiers.
alter table public.crm_records
  add column crm_region public.region_code,
  add column crm_specialties text[],
  add column priority text not null default 'normal' check (priority in ('high','normal','low')),
  add column fee_clp integer check (fee_clp between 0 and 1000000000),
  add column commission_pct numeric(5,2) check (commission_pct between 0 and 100);
alter table public.lead_enquiries add column region public.region_code;

-- Manual classifications take precedence over the last enquiry or linked profile.
create view private.commercial_directory as
select d.*, coalesce(r.crm_region, e.region, c.region, p.region) as region,
  coalesce(r.crm_specialties, e.specialties, array(
    select specialty_code from public.center_specialties where center_id=d.center_id
    union select specialty_code from public.professional_specialties where professional_id=d.professional_id and active
  )) as specialties, r.priority, r.fee_clp, r.commission_pct
from private.crm_directory d
join public.crm_records r on r.id=d.id
left join public.centers c on c.id=d.center_id
left join public.professional_profiles p on p.user_id=d.professional_id
left join lateral (select region, specialties from public.lead_enquiries
  where record_id=d.id order by received_at desc, id limit 1) e on true;
revoke all on private.commercial_directory from public, anon, authenticated;

create function public.commercial_directory(
  p_stage text default null, p_search text default '', p_relationship text default null,
  p_kind text default null, p_region text default null, p_specialty text default null, p_priority text default null
) returns setof private.commercial_directory language plpgsql stable security definer set search_path='' as $$
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  return query select d.* from private.commercial_directory d
    where (p_stage is null or d.stage=p_stage)
      and (p_relationship is null or d.relationship=p_relationship)
      and (p_kind is null or d.kind=p_kind)
      and (p_region is null or d.region=p_region)
      and (p_specialty is null or p_specialty=any(d.specialties))
      and (p_priority is null or d.priority=p_priority)
      and position(lower(coalesce(p_search,'')) in lower(concat_ws(' ', d.name,d.email,d.contact_name)))>0
    order by d.updated_at desc, d.id;
end $$;

create function public.save_commercial_record(
  p_id uuid, p_stage text, p_owner uuid, p_name text, p_contact text,
  p_region public.region_code, p_specialties text[], p_priority text, p_fee integer, p_commission numeric,
  p_version timestamptz
) returns void language plpgsql security definer set search_path='' as $$
declare previous public.crm_records;
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into previous from public.crm_records where id=p_id for update;
  if not found or previous.updated_at is distinct from p_version then raise exception 'STALE_RECORD'; end if;
  if cardinality(p_specialties)>17 or exists(select 1 from unnest(p_specialties) s
      where not exists(select 1 from public.specialties c where c.code=s))
    or p_commission<>round(p_commission,2) then raise exception 'INVALID_TERMS'; end if;
  perform public.update_crm(p_id,p_stage,p_owner,p_name,p_contact);
  update public.crm_records set crm_region=p_region, crm_specialties=p_specialties,
    priority=p_priority, fee_clp=p_fee, commission_pct=p_commission where id=p_id;
  if (previous.fee_clp, previous.commission_pct, previous.stage) is distinct from (p_fee,p_commission,p_stage) then
    perform public.add_crm_activity(p_id,'note',
      format('Etapa: %s · Arancel: %s · Comisión Redvia: %s',
        case p_stage when 'new' then 'Nuevo' when 'contacted' then 'Contactado' when 'qualified' then 'Calificado'
          when 'negotiating' then 'En negociación' when 'active' then 'Activo' else 'Inactivo' end,
        coalesce(p_fee::text || ' CLP','por definir'), coalesce(p_commission::text || ' %','por definir')),null);
  end if;
end $$;

create function public.commercial_metrics() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  return (select jsonb_build_object(
    'centers', count(*) filter(where kind='center'),
    'professionals', count(*) filter(where kind='professional'),
    'new', count(*) filter(where stage='new'),
    'negotiating', count(*) filter(where stage='negotiating'),
    'active', count(*) filter(where stage='active'),
    'messages', (select count(*) from public.contact_messages where status='new'),
    'enquiries', (select count(*) from public.lead_enquiries),
    'due', (select count(*) from public.crm_activities where completed_at is null
      and due_date <= (now() at time zone 'America/Santiago')::date)
  ) from private.crm_directory);
end $$;

create function public.capture_web_interest(p_kind text,p_name text,p_person text,p_location text,p_email text,p_phone text,
  p_specialties text[],p_availability text,p_consent boolean,p_region public.region_code)
returns void language plpgsql security definer set search_path='' as $$
declare addr text:=lower(btrim(p_email)); specs text[]; fingerprint_value text; record_key uuid;
begin
  if p_consent is not true or p_kind is null or p_kind not in ('center','professional') then raise exception 'INVALID_INTAKE'; end if;
  select array_agg(distinct code order by code) into specs from unnest(p_specialties) code;
  if specs is null or exists(select 1 from unnest(specs) s where not exists(select 1 from public.specialties c where c.code=s)) then raise exception 'INVALID_INTAKE'; end if;
  perform pg_advisory_xact_lock(hashtextextended('crm:'||p_kind||':'||addr,0));
  fingerprint_value:=md5(lower(jsonb_build_array(btrim(p_name),btrim(p_person),btrim(p_location),p_phone,specs,btrim(p_availability),p_region)::text));
  if exists(select 1 from public.lead_enquiries where kind=p_kind and email=addr and fingerprint=fingerprint_value and received_at>now()-interval '7 days') then return; end if;
  if (select count(*) from public.lead_enquiries where kind=p_kind and email=addr and received_at>now()-interval '1 hour')>=5 then raise exception 'INTAKE_LIMIT'; end if;
  select d.id into record_key from private.crm_directory d where d.kind=p_kind and d.email=addr
    and (p_kind='professional' or lower(d.name)=lower(btrim(p_name)) or d.relationship='prospect')
    order by (lower(d.name)=lower(btrim(p_name))) desc,(d.relationship<>'prospect') desc,d.id limit 1;
  if record_key is null then
    insert into public.crm_records(prospect_type,prospect_name,contact_email,contact_name,contact_channel,contact_source,obtained_on)
      values(p_kind,btrim(p_name),addr,btrim(p_person),addr,'Formulario web de telemedicina',(now() at time zone 'America/Santiago')::date) returning id into record_key;
  end if;
  insert into public.lead_enquiries(record_id,kind,name,contact_person,location,email,phone,specialties,availability,consent_version,fingerprint,region)
    values(record_key,p_kind,btrim(p_name),btrim(p_person),btrim(p_location),addr,p_phone,specs,btrim(p_availability),'interes-2026-12',fingerprint_value,p_region);
  update public.crm_records set updated_at=now() where id=record_key;
  perform private.audit('crm',record_key,'web_interest_received');
  insert into public.notifications(recipient_id,kind) select id,'web_interest_received' from public.profiles where role in ('admin','commercial');
end $$;


-- Enrich only newly inserted records. Duplicate rows never overwrite a negotiation.
create function public.import_commercial_contacts(p_rows jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item jsonb; result jsonb; added integer:=0;
begin
  if not private.is_staff() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 500 then raise exception 'INVALID_IMPORT'; end if;
  for item in select value from jsonb_array_elements(p_rows) order by value->>'kind',lower(btrim(value->>'email')) loop
    result:=public.import_crm_prospects(jsonb_build_array(item));
    if result->>'first_id' is not null then
      if item->>'specialty' is not null and not exists(select 1 from public.specialties where code=item->>'specialty') then
        raise exception 'INVALID_IMPORT';
      end if;
      update public.crm_records set crm_region=item->>'region', priority=coalesce(item->>'priority','normal'),
        crm_specialties=case when item->>'specialty' is not null then array[item->>'specialty'] end
        where id=(result->>'first_id')::uuid;
      added:=added+1;
    end if;
  end loop;
  return jsonb_build_object('added',added,'duplicates',jsonb_array_length(p_rows)-added);
end $$;

create function public.export_commercial_contacts(p_stage text, p_search text, p_relationship text,
  p_kind text, p_region text, p_specialty text, p_priority text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare rows jsonb;
begin
  if not private.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(d)), '[]') into rows from
    (select c.name as nombre,c.kind as tipo,c.relationship as relacion,c.email as correo,c.stage as etapa,c.source as fuente,c.obtained_on as fecha,
      e.phone as telefono,e.location as ubicacion,c.next_action as proxima_accion,c.due_date as seguimiento,
      c.region, array_to_string(c.specialties, ', ') as especialidades, c.priority as prioridad, c.fee_clp as arancel, c.commission_pct as porcentaje
     from public.commercial_directory(p_stage,p_search,p_relationship,p_kind,p_region,p_specialty,p_priority) c
     left join lateral (select q.phone,q.location from public.lead_enquiries q where q.record_id=c.id order by received_at desc limit 1) e on true limit 5001) d;
  if jsonb_array_length(rows)>5000 then raise exception 'EXPORT_LIMIT'; end if;
  perform private.audit('export',gen_random_uuid(),'export_crm');
  return rows;
end $$;

revoke all on function public.commercial_directory(text,text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.commercial_directory(text,text,text,text,text,text,text) to authenticated;
revoke all on function public.save_commercial_record(uuid,text,uuid,text,text,public.region_code,text[],text,integer,numeric,timestamptz) from public, anon, authenticated;
grant execute on function public.save_commercial_record(uuid,text,uuid,text,text,public.region_code,text[],text,integer,numeric,timestamptz) to authenticated;
revoke all on function public.commercial_metrics() from public, anon, authenticated;
grant execute on function public.commercial_metrics() to authenticated;
revoke all on function public.import_commercial_contacts(jsonb) from public, anon, authenticated;
grant execute on function public.import_commercial_contacts(jsonb) to authenticated;
revoke all on function public.export_commercial_contacts(text,text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.export_commercial_contacts(text,text,text,text,text,text,text) to authenticated;
revoke all on function public.capture_web_interest(text,text,text,text,text,text,text[],text,boolean,public.region_code) from public, anon, authenticated;
grant execute on function public.capture_web_interest(text,text,text,text,text,text,text[],text,boolean,public.region_code) to service_role;
