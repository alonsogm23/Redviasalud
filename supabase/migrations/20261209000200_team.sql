alter table public.profiles add column staff_return_role text check (staff_return_role in ('center','professional'));
create table public.business_invitations (
  id uuid primary key default gen_random_uuid(), purpose text not null check(purpose in ('prospect','team')),
  email text not null check(email=lower(btrim(email)) and length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  record_id uuid references public.crm_records(id), access_role text not null,
  invited_by uuid not null references public.profiles(id), created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now()+interval '14 days'), accepted_at timestamptz, revoked_at timestamptz,
  sent_at timestamptz, attempts integer not null default 0, retry_at timestamptz not null default now(), lease uuid,
  check((purpose='team' and record_id is null and access_role in ('admin','commercial'))
    or (purpose='prospect' and record_id is not null and access_role in ('center','professional')))
);
create unique index business_open_team on public.business_invitations(email) where purpose='team' and revoked_at is null and accepted_at is null;
create unique index business_open_prospect on public.business_invitations(record_id) where purpose='prospect' and revoked_at is null and accepted_at is null;
alter table public.business_invitations enable row level security;
revoke all on public.business_invitations from public,anon,authenticated;
grant select on public.business_invitations to authenticated;
create policy business_invitation_read on public.business_invitations for select to authenticated using
  ((select private.is_admin()) or (purpose='prospect' and (select private.is_staff())));

create function public.invite_business_contact(p_record uuid default null,p_email text default null,p_role text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare addr text; kind text; invitation uuid; role_name text; contact public.crm_records;
begin
  if p_record is null then
    perform pg_advisory_xact_lock(91730521);
    if not private.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
    kind:='team'; role_name:=p_role; addr:=lower(btrim(p_email));
    if role_name is null or role_name not in ('commercial','admin') then raise exception 'INVALID_ROLE'; end if;
    if exists(select 1 from public.profiles p join auth.users u on u.id=p.id where lower(u.email)=addr and p.role in ('admin','commercial')) then raise exception 'ALREADY_MEMBER'; end if;
  else
    if not private.is_staff() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
    select * into contact from public.crm_records where id=p_record and prospect_type is not null for update;
    if not found then raise exception 'INVALID_TRANSITION'; end if;
    kind:='prospect'; role_name:=contact.prospect_type; addr:=contact.contact_email;
  end if;
  update public.business_invitations set revoked_at=now() where purpose=kind and email=addr and (kind='team' or record_id=p_record)
    and (expires_at<=now() or attempts>=6) and revoked_at is null and accepted_at is null;
  select id into invitation from public.business_invitations where purpose=kind and email=addr and (kind='team' or record_id=p_record)
    and accepted_at is null and revoked_at is null;
  if invitation is not null then return invitation; end if;
  insert into public.business_invitations(purpose,email,record_id,access_role,invited_by) values(kind,addr,p_record,role_name,auth.uid()) returning id into invitation;
  if kind='prospect' then
    insert into public.crm_activities(record_id,author_id,kind,body) values(p_record,auth.uid(),'note','Invitación de registro voluntario puesta en cola.');
  end if;
  perform private.audit('invitation',invitation,'business_invited');
  return invitation;
end $$;

create function public.revoke_business_invite(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(91730521);
  update public.business_invitations set revoked_at=now() where id=p_id and accepted_at is null and revoked_at is null
    and (private.is_admin() or (purpose='prospect' and private.is_staff()));
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  perform private.audit('invitation',p_id,'business_invitation_revoked');
end $$;

create function public.my_staff_invitation() returns table(id uuid,access_role text,expires_at timestamptz)
language sql stable security definer set search_path='' as $$
  select i.id,i.access_role,i.expires_at from public.business_invitations i join auth.users u on lower(u.email)=i.email
  join public.profiles issuer on issuer.id=i.invited_by and issuer.role='admin'
  where u.id=auth.uid() and u.email_confirmed_at is not null and i.purpose='team'
    and i.revoked_at is null and i.accepted_at is null and i.expires_at>now()
$$;
create function public.accept_staff_invitation(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare assigned text;
begin
  perform pg_advisory_xact_lock(91730521);
  if auth.jwt()->>'aal' is distinct from 'aal2' then raise exception 'MFA_REQUIRED' using errcode='42501'; end if;
  select access_role into assigned from public.my_staff_invitation() where id=p_id;
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  update public.profiles set staff_return_role=role,role=assigned where id=auth.uid() and role in ('center','professional');
  if not found then raise exception 'INVALID_TRANSITION'; end if;
  update public.business_invitations set accepted_at=now() where id=p_id;
  perform private.audit('staff',auth.uid(),'staff_joined_'||assigned);
end $$;

create function public.manage_staff_access(p_user uuid,p_role text) returns void language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(91730521);
  if not private.is_admin() or p_user=auth.uid() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_role is null or p_role not in ('admin','commercial','remove') then raise exception 'INVALID_ROLE'; end if;
  update public.profiles set role=case when p_role='remove' then coalesce(staff_return_role,'professional') else p_role end,
    staff_return_role=case when p_role='remove' then null else staff_return_role end
    where id=p_user and role in ('admin','commercial');
  if not found then raise exception 'INVALID_TRANSITION'; end if;
  if p_role<>'admin' then update public.business_invitations set revoked_at=now()
    where purpose='team' and invited_by=p_user and accepted_at is null and revoked_at is null; end if;
  if p_role='remove' then update public.crm_records set assigned_to=null where assigned_to=p_user; end if;
  perform private.audit('staff',p_user,'staff_access_'||p_role);
end $$;

create function public.claim_business_emails(p_lease uuid,p_limit int) returns table(id uuid,email text,purpose text,access_role text)
language sql security definer set search_path='' as $$
  with batch as (
    select i.id from public.business_invitations i left join public.crm_records r on r.id=i.record_id
    where i.sent_at is null and i.accepted_at is null and i.revoked_at is null and i.expires_at>now() and i.retry_at<=now() and i.attempts<6
      and (i.purpose='team' or r.prospect_type is not null)
    order by i.created_at limit greatest(0,least(p_limit,20)) for update of i skip locked)
  update public.business_invitations i set lease=p_lease,retry_at=now()+interval '5 minutes',attempts=attempts+1
    from batch where i.id=batch.id returning i.id,i.email,i.purpose,i.access_role
$$;
create function public.finish_business_email(p_id uuid,p_lease uuid,p_sent boolean) returns void language sql security definer set search_path='' as $$
  update public.business_invitations set sent_at=case when p_sent then now() end,lease=null,retry_at=now()+interval '10 minutes'
    where id=p_id and lease=p_lease and sent_at is null
$$;
revoke all on function public.invite_business_contact(uuid,text,text),public.revoke_business_invite(uuid),public.my_staff_invitation(),
  public.accept_staff_invitation(uuid),public.manage_staff_access(uuid,text),public.claim_business_emails(uuid,int),
  public.finish_business_email(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.invite_business_contact(uuid,text,text),public.revoke_business_invite(uuid),public.my_staff_invitation(),
  public.accept_staff_invitation(uuid),public.manage_staff_access(uuid,text) to authenticated;
grant execute on function public.claim_business_emails(uuid,int),public.finish_business_email(uuid,uuid,boolean) to service_role;

