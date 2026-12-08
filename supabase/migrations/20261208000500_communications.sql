create table public.proposal_messages (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id),
  author_id uuid not null references public.profiles(id),
  author_side text not null check (author_side in ('center','professional','staff')),
  body text not null check (char_length(btrim(body)) between 2 and 2000),
  created_at timestamptz not null default now()
);
create index proposal_messages_history on public.proposal_messages (proposal_id, created_at desc, id);
alter table public.proposal_messages enable row level security;
revoke all on table public.proposal_messages from public, anon, authenticated;
grant select on table public.proposal_messages to authenticated;
create policy proposal_messages_read on public.proposal_messages for select to authenticated using (private.proposal_access(proposal_id));

create function public.post_proposal_message(p_id uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  opportunity public.opportunities;
  intro public.introductions;
  proposal public.proposals;
  author_side text;
begin
  if not private.proposal_access(p_id) then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  select o.* into opportunity
  from public.opportunities o join public.introductions i on i.opportunity_id = o.id
  join public.proposals p on p.introduction_id = i.id where p.id = p_id for update of o;
  if not found then raise exception 'FORBIDDEN' using errcode = '42501'; end if;

  select i.* into intro from public.introductions i join public.proposals p on p.introduction_id = i.id where p.id = p_id for update of i;
  select * into proposal from public.proposals where id = p_id for update;

  author_side := case
    when private.is_staff() then 'staff'
    when intro.professional_id = actor and private.role_of() = 'professional' then 'professional'
    when private.center_access(opportunity.center_id, true) then 'center'
    else null
  end;
  if author_side is null then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if proposal.status not in ('sent','negotiating','accepted') then raise exception 'INVALID_TRANSITION'; end if;
  if intro.approved_at is null or intro.consented_at is null or intro.revoked_at is not null
     or not private.is_verified(intro.professional_id, opportunity.specialty_code) then raise exception 'CONSENT_REQUIRED'; end if;
  insert into public.proposal_messages (proposal_id, author_id, author_side, body)
  values (p_id, actor, author_side, btrim(p_body));
  perform private.audit('proposal', p_id, 'proposal_message');
  if intro.professional_id <> actor then perform private.notify(intro.professional_id, 'proposal_message'); end if;
  perform private.notify(m.user_id, 'proposal_message') from public.center_members m where m.center_id = opportunity.center_id and m.user_id <> actor;
  if author_side <> 'staff' then
    perform private.notify(p.id, 'proposal_message') from public.profiles p where p.id = intro.invited_by and p.role in ('admin','commercial');
  end if;
end;
$$;

alter table public.crm_activities add column reminded_at timestamptz;
create index crm_reminders_queue on public.crm_activities (due_date, id)
  where completed_at is null and reminded_at is null and due_date is not null;

create function public.queue_crm_reminders(p_limit integer default 100) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  alert record;
  queued integer := 0;
begin
  for alert in
    select a.id, coalesce(owner.id, author.id) as recipient
    from public.crm_activities a join public.crm_records r on r.id = a.record_id
    left join public.profiles owner on owner.id = r.assigned_to and owner.role in ('admin','commercial')
    left join public.profiles author on author.id = a.author_id and author.role in ('admin','commercial')
    where a.completed_at is null and a.reminded_at is null and coalesce(owner.id, author.id) is not null
      and a.due_date <= (now() at time zone 'America/Santiago')::date
    order by a.due_date, a.id limit least(greatest(coalesce(p_limit, 100), 1), 250)
    for update of a skip locked
  loop
    update public.crm_activities set reminded_at = now() where id = alert.id;
    perform private.notify(alert.recipient, 'crm_reminder_due');
    queued := queued + 1;
  end loop;
  return queued;
end;
$$;

revoke all on function public.post_proposal_message(uuid,text), public.queue_crm_reminders(integer)
  from public, anon, authenticated;
grant execute on function public.post_proposal_message(uuid,text) to authenticated;
grant execute on function public.queue_crm_reminders(integer) to service_role;
