create schema private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;
alter default privileges in schema private revoke execute on functions from public;

create table public.specialties (
  code text primary key,
  name text not null unique
);
insert into public.specialties (code, name) values
  ('cardiologia','Cardiología'), ('dermatologia','Dermatología'),
  ('endocrinologia','Endocrinología'), ('gastroenterologia','Gastroenterología'), ('geriatria','Geriatría'),
  ('ginecologia','Obstetricia y ginecología'), ('medicina-familiar','Medicina familiar'),
  ('medicina-interna','Medicina interna'), ('nefrologia','Nefrología'), ('neurologia','Neurología'),
  ('oftalmologia','Oftalmología'), ('otorrinolaringologia','Otorrinolaringología'), ('pediatria','Pediatría'),
  ('psiquiatria','Psiquiatría'), ('reumatologia','Reumatología'), ('traumatologia','Traumatología y ortopedia'),
  ('urologia','Urología');

create domain public.region_code as text
  check (value in ('AP','TA','AN','AT','CO','VS','RM','LI','ML','NB','BI','AR','LR','LL','AI','MA'));
create domain public.slot_list as text[]
  check (cardinality(value) <= 14 and
         value <@ array['lun-am','lun-pm','mar-am','mar-pm','mie-am','mie-pm','jue-am','jue-pm','vie-am','vie-pm','sab-am','sab-pm','dom-am','dom-pm']::text[]);
create domain public.modality_list as text[]
  check (cardinality(value) between 1 and 2 and value <@ array['presencial','telemedicina']::text[]);
create domain public.collaboration_list as text[]
  check (cardinality(value) <= 4 and value <@ array['jornadas','agenda','convenio','otro']::text[]);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('professional','center','admin','commercial')),
  display_name text not null check (char_length(btrim(display_name)) between 2 and 120),
  email_notifications boolean not null default false,
  created_at timestamptz not null default now()
);

create function private.on_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  account_role text := new.raw_user_meta_data->>'account_role';
  name text := btrim(coalesce(new.raw_user_meta_data->>'display_name', ''));
begin
  insert into public.profiles (id, role, display_name) values (
    new.id,
    case when account_role = 'center' then 'center' else 'professional' end,
    case when char_length(name) between 2 and 120 then name else 'Cuenta Redvia' end
  );
  return new;
end;
$$;
create trigger redvia_new_user
after insert on auth.users for each row execute function private.on_signup();

create table public.professional_profiles (
  user_id uuid primary key references public.profiles(id),
  full_name text not null check (char_length(btrim(full_name)) between 3 and 120),
  region public.region_code not null,
  commune text not null check (char_length(btrim(commune)) between 2 and 100),
  modalities public.modality_list not null,
  availability public.slot_list not null default '{}',
  preferences public.collaboration_list not null default '{}',
  years_experience smallint not null check (years_experience between 0 and 80),
  bio text not null default '' check (char_length(bio) <= 1800),
  discoverable boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.professional_specialties (
  professional_id uuid not null references public.professional_profiles(user_id),
  specialty_code text not null references public.specialties(code),
  active boolean not null default true,
  primary key (professional_id, specialty_code)
);
create index specialties_matching on public.professional_specialties (specialty_code, professional_id) where active;

create table public.verifications (
  professional_id uuid not null,
  specialty_code text not null,
  registry_number text not null check (registry_number ~ '^[0-9]{1,24}$'),
  status text not null default 'pending' check (status in ('pending','verified','rejected','revoked')),
  submitted_at timestamptz not null default now(),
  checked_at timestamptz,
  checked_by uuid references public.profiles(id),
  review_note text check (char_length(review_note) <= 1000),
  primary key (professional_id, specialty_code),
  foreign key (professional_id, specialty_code) references public.professional_specialties(professional_id, specialty_code),
  check (status = 'pending' or (checked_at is not null and checked_by is not null))
);
create index verifications_review on public.verifications (status, submitted_at);

create table public.centers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 3 and 140),
  region public.region_code not null,
  commune text not null check (char_length(btrim(commune)) between 2 and 100),
  modalities public.modality_list not null,
  business_email text not null check (char_length(business_email) <= 254 and business_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  description text not null default '' check (char_length(description) <= 1600),
  updated_at timestamptz not null default now()
);
create table public.center_specialties (
  center_id uuid not null references public.centers(id),
  specialty_code text not null references public.specialties(code),
  primary key (center_id, specialty_code)
);
create table public.center_members (
  center_id uuid not null references public.centers(id),
  user_id uuid not null references public.profiles(id),
  role text not null check (role in ('owner','editor','viewer')),
  joined_at timestamptz not null default now(),
  primary key (center_id, user_id)
);
create index center_members_by_user on public.center_members (user_id, center_id);
create unique index center_one_owner on public.center_members (center_id) where role = 'owner';
create table public.center_invitations (
  id uuid primary key default gen_random_uuid(),
  center_id uuid not null references public.centers(id),
  email text not null check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  access_role text not null check (access_role in ('editor','viewer')),
  invited_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz,
  revoked_at timestamptz
);
create index center_invitations_by_email on public.center_invitations (email) where accepted_at is null and revoked_at is null;

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  center_id uuid not null references public.centers(id),
  title text not null check (char_length(btrim(title)) between 5 and 140),
  specialty_code text not null references public.specialties(code),
  modality text not null check (modality in ('presencial','telemedicina')),
  region public.region_code not null,
  commune text not null check (char_length(btrim(commune)) between 2 and 100),
  schedule public.slot_list not null default '{}',
  min_experience smallint not null default 0 check (min_experience between 0 and 80),
  collaboration_kind text not null check (collaboration_kind in ('jornadas','agenda','convenio','otro')),
  description text not null check (char_length(btrim(description)) between 12 and 2400),
  requirements text not null default '' check (char_length(requirements) <= 1200),
  status text not null default 'draft' check (status in ('draft','submitted','open','paused','closed')),
  public_summary text check (char_length(btrim(public_summary)) between 15 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index opportunities_by_center on public.opportunities (center_id, updated_at desc);
create index opportunities_open on public.opportunities (specialty_code, region, modality) where status = 'open';

create table public.interests (
  opportunity_id uuid not null references public.opportunities(id),
  professional_id uuid not null references public.professional_profiles(user_id),
  created_at timestamptz not null default now(),
  primary key (opportunity_id, professional_id)
);
create index interests_professional on public.interests (professional_id, created_at desc);

create table public.introductions (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id),
  professional_id uuid not null references public.professional_profiles(user_id),
  invited_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  consented_at timestamptz,
  approved_at timestamptz,
  revoked_at timestamptz,
  unique (opportunity_id, professional_id),
  check (approved_at is null or consented_at is not null)
);
create index introductions_professional on public.introductions (professional_id, created_at desc);

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  introduction_id uuid not null unique references public.introductions(id),
  current_revision integer not null default 1 check (current_revision >= 1),
  status text not null default 'sent' check (status in ('sent','negotiating','accepted','rejected','withdrawn')),
  center_accepted_at timestamptz,
  professional_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'accepted' or (center_accepted_at is not null and professional_accepted_at is not null))
);

create table public.proposal_revisions (
  proposal_id uuid not null references public.proposals(id),
  revision integer not null check (revision >= 1),
  offered_by uuid not null references public.profiles(id),
  offered_at timestamptz not null default now(),
  collaboration_kind text not null check (collaboration_kind in ('jornadas','agenda','convenio','otro')),
  fee_clp integer check (fee_clp between 0 and 1000000000),
  commission_kind text not null check (commission_kind in ('none','percent','fixed')),
  commission_value numeric(12,2),
  center_share numeric(5,2),
  professional_share numeric(5,2),
  redvia_share numeric(5,2),
  payment_terms text not null check (char_length(btrim(payment_terms)) between 5 and 1800),
  notes text not null default '' check (char_length(notes) <= 1500),
  start_date date not null check (isfinite(start_date)),
  end_date date check (isfinite(end_date) and end_date >= start_date),
  primary key (proposal_id, revision),
  check (
    (commission_kind = 'none' and commission_value is null) or
    (commission_kind = 'percent' and commission_value is not null and commission_value between 0 and 100) or
    (commission_kind = 'fixed' and commission_value is not null and commission_value between 0 and 1000000000 and commission_value = trunc(commission_value))
  ),
  check (
    (center_share is null and professional_share is null and redvia_share is null) or
    (center_share is not null and professional_share is not null and redvia_share is not null and
     center_share between 0 and 100 and professional_share between 0 and 100 and redvia_share between 0 and 100
     and center_share + professional_share + redvia_share = 100)
  )
);
alter table public.proposals add constraint proposals_current_revision_fkey
  foreign key (id, current_revision) references public.proposal_revisions(proposal_id, revision) deferrable initially deferred;

create table public.agreements (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null unique,
  revision integer not null,
  status text not null default 'pending_signature' check (status in ('pending_signature','active','ended','canceled')),
  created_at timestamptz not null default now(),
  activated_at timestamptz,
  foreign key (proposal_id, revision) references public.proposal_revisions(proposal_id, revision)
);
create table public.agreement_documents (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.agreements(id),
  object_path text not null unique,
  name text not null check (char_length(name) between 1 and 160),
  uploaded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index documents_by_agreement on public.agreement_documents (agreement_id);

create table public.crm_records (
  id uuid primary key default gen_random_uuid(),
  center_id uuid unique references public.centers(id),
  professional_id uuid unique references public.professional_profiles(user_id),
  stage text not null default 'new' check (stage in ('new','contacted','qualified','negotiating','active','inactive')),
  assigned_to uuid references public.profiles(id),
  contact_name text not null default '' check (char_length(contact_name) <= 140),
  contact_channel text not null default '' check (char_length(contact_channel) <= 240),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(center_id, professional_id) = 1)
);
create table public.crm_activities (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.crm_records(id),
  author_id uuid not null references public.profiles(id),
  kind text not null check (kind in ('note','call','email','meeting','reminder')),
  body text not null check (char_length(btrim(body)) between 3 and 2000),
  due_date date check (isfinite(due_date)),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  check (kind <> 'reminder' or due_date is not null)
);
create index activities_by_record on public.crm_activities (record_id, created_at desc);
create index activities_due on public.crm_activities (due_date) where completed_at is null and due_date is not null;

create table public.content_pages (
  slug text primary key check (slug in ('como-funciona','centros-medicos','profesionales','especialidades','nosotros','preguntas-frecuentes','contacto','privacidad','terminos')),
  title text not null check (char_length(btrim(title)) between 4 and 100),
  summary text not null check (char_length(btrim(summary)) between 12 and 450),
  body text not null default '' check (char_length(body) <= 12000),
  published boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  email text not null check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  topic text not null check (topic in ('center','professional','privacy','other')),
  message text not null check (char_length(btrim(message)) between 10 and 2400),
  status text not null default 'new' check (status in ('new','contacted','resolved')),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id),
  kind text not null,
  occurred_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_inbox on public.notifications (recipient_id, occurred_at desc);
create index notifications_unread on public.notifications (recipient_id) where read_at is null;

create table private.notification_outbox (
  notification_id uuid primary key references public.notifications(id),
  attempts smallint not null default 0,
  available_at timestamptz not null default now(),
  leased_until timestamptz,
  lease_id uuid,
  sent_at timestamptz,
  abandoned_at timestamptz
);
create index outbox_delivery on private.notification_outbox (available_at) where sent_at is null and abandoned_at is null;

create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id),
  entity text not null,
  entity_id uuid not null,
  event text not null,
  occurred_at timestamptz not null default now()
);
create index audit_by_entity on public.audit_events (entity, entity_id, occurred_at desc);

create function private.role_of() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid());
$$;
create function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.role_of() in ('admin','commercial') and (select auth.jwt()->>'aal') = 'aal2', false);
$$;
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.role_of() = 'admin' and (select auth.jwt()->>'aal') = 'aal2', false);
$$;
create function private.center_access(p_center uuid, p_write boolean default false) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.center_members
    where center_id = p_center and user_id = (select auth.uid())
      and (not p_write or role in ('owner','editor'))
  );
$$;
create function private.center_owner(p_center uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.center_members
    where center_id = p_center and user_id = (select auth.uid()) and role = 'owner'
  );
$$;
create function private.proposal_access(p_proposal uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_staff() or exists (
    select 1 from public.proposals p
    join public.introductions i on i.id = p.introduction_id
    join public.opportunities o on o.id = i.opportunity_id
    where p.id = p_proposal and (i.professional_id = (select auth.uid()) or private.center_access(o.center_id))
  );
$$;
create function private.agreement_access(p_agreement uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.agreements a where a.id = p_agreement and private.proposal_access(a.proposal_id)
  );
$$;

grant execute on function private.role_of(), private.is_staff(), private.is_admin(),
  private.center_access(uuid,boolean), private.center_owner(uuid), private.proposal_access(uuid),
  private.agreement_access(uuid) to authenticated;

do $$
declare
  relation text;
begin
  foreach relation in array array['specialties','profiles','professional_profiles','professional_specialties','verifications',
    'centers','center_specialties','center_members','center_invitations','opportunities','interests','introductions','proposals',
    'proposal_revisions','agreements','agreement_documents','crm_records','crm_activities','content_pages',
    'contact_messages','notifications','audit_events']
  loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on table public.%I from public, anon, authenticated', relation);
    execute format('grant select on table public.%I to authenticated', relation);
  end loop;
end;
$$;
alter table private.notification_outbox enable row level security;
grant select on public.specialties, public.content_pages to anon;

create policy specialty_catalog on public.specialties for select using (true);
create policy own_account on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_staff()));
create policy professional_read on public.professional_profiles for select to authenticated using (user_id = (select auth.uid()) or (select private.is_staff()));
create policy specialty_read on public.professional_specialties for select to authenticated using (professional_id = (select auth.uid()) or (select private.is_staff()));
create policy verification_read on public.verifications for select to authenticated using (professional_id = (select auth.uid()) or (select private.is_admin()));
create policy center_read on public.centers for select to authenticated using ((select private.is_staff()) or private.center_access(id));
create policy center_specialty_read on public.center_specialties for select to authenticated using ((select private.is_staff()) or private.center_access(center_id));
create policy membership_read on public.center_members for select to authenticated using (user_id = (select auth.uid()) or (select private.is_staff()) or private.center_owner(center_id));
create policy team_invitation_read on public.center_invitations for select to authenticated using (private.center_owner(center_id));
create policy opportunity_read on public.opportunities for select to authenticated using ((select private.is_staff()) or private.center_access(center_id));
create policy interest_read on public.interests for select to authenticated using (professional_id = (select auth.uid()) or (select private.is_staff()));
create policy introduction_read on public.introductions for select to authenticated using (professional_id = (select auth.uid()) or (select private.is_staff()));
create policy proposal_read on public.proposals for select to authenticated using (private.proposal_access(id));
create policy proposal_revision_read on public.proposal_revisions for select to authenticated using (private.proposal_access(proposal_id));
create policy agreement_read on public.agreements for select to authenticated using (private.proposal_access(proposal_id));
create policy document_read on public.agreement_documents for select to authenticated using (private.agreement_access(agreement_id));
create policy crm_read on public.crm_records for select to authenticated using ((select private.is_staff()));
create policy crm_activity_read on public.crm_activities for select to authenticated using ((select private.is_staff()));
create policy content_public on public.content_pages for select using (published);
create policy content_editor on public.content_pages for select to authenticated using ((select private.is_admin()));
create policy contact_read on public.contact_messages for select to authenticated using ((select private.is_staff()));
create policy notification_owner on public.notifications for select to authenticated using (recipient_id = (select auth.uid()));
create policy audit_read on public.audit_events for select to authenticated using ((select private.is_admin()));
