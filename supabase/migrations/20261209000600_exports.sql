create function private.accept_prospect_invite() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.business_invitations set accepted_at=now() where record_id=new.id and purpose='prospect'
    and revoked_at is null and accepted_at is null and expires_at>now();
  return new;
end $$;
create trigger prospect_invite_linked after update of prospect_type on public.crm_records for each row
when(old.prospect_type is not null and new.prospect_type is null) execute function private.accept_prospect_invite();

create function public.export_business_data(p_kind text,p_stage text default null,p_search text default '',p_relationship text default null,
  p_month date default null,p_center uuid default null,p_professional uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare rows jsonb;
begin
  if not private.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_kind='crm' then
    select coalesce(jsonb_agg(to_jsonb(d)), '[]') into rows from
      (select c.name as nombre,c.kind as tipo,c.relationship as relacion,c.email as correo,c.stage as etapa,c.source as fuente,c.obtained_on as fecha,
        e.phone as telefono,e.location as ubicacion,c.next_action as proxima_accion,c.due_date as seguimiento
       from public.crm_directory(p_stage,p_search,p_relationship) c
       left join lateral (select q.phone,q.location from public.lead_enquiries q where q.record_id=c.id order by received_at desc limit 1) e on true limit 5001) d;
  elsif p_kind='finanzas' then
    select coalesce(jsonb_agg(to_jsonb(d)), '[]') into rows from
      (select period as mes,center_name as centro,professional_name as especialista,visits as consultas,fee_clp as arancel,gross as total,
        center_clp as importe_centro,professional_clp as importe_especialista,redvia_clp as importe_redvia,paid_clp as cobrado,state as estado
       from public.finance_report(p_month,p_center,p_professional) limit 5001) d;
  else raise exception 'INVALID_EXPORT'; end if;
  if jsonb_array_length(rows)>5000 then raise exception 'EXPORT_LIMIT'; end if;
  perform private.audit('export',gen_random_uuid(),'export_'||p_kind);
  return rows;
end $$;
revoke all on function private.accept_prospect_invite(),public.export_business_data(text,text,text,text,date,uuid,uuid) from public,anon,authenticated;
grant execute on function public.export_business_data(text,text,text,text,date,uuid,uuid) to authenticated;

