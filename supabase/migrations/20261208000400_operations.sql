alter table public.profiles
  add column terms_version text,
  add column terms_accepted_at timestamptz,
  add constraint terms_acceptance_pair check (num_nonnulls(terms_version, terms_accepted_at) in (0,2));

create or replace function private.on_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  account_role text := new.raw_user_meta_data->>'account_role';
  name text := btrim(coalesce(new.raw_user_meta_data->>'display_name', ''));
begin
  if coalesce(new.raw_user_meta_data->>'terms_version', '') <> '2026-12-08' then
    raise exception 'TERMS_REQUIRED' using errcode = '23514';
  end if;
  insert into public.profiles (id, role, display_name, terms_version, terms_accepted_at) values (
    new.id,
    case when account_role = 'center' then 'center' else 'professional' end,
    case when char_length(name) between 2 and 120 then name else 'Cuenta Redvia' end,
    '2026-12-08', now()
  );
  return new;
end;
$$;

create function public.professional_directory(
  p_search text default '', p_region text default null, p_specialty text default null,
  p_verification text default null, p_offset integer default 0, p_limit integer default 20
)
returns table (
  user_id uuid, full_name text, region text, commune text, years_experience smallint,
  verified_count bigint, pending_count bigint, total bigint
)
language sql stable security definer set search_path = '' as $$
  with listed as (
    select p.user_id, p.full_name, p.region::text, p.commune, p.years_experience,
      count(*) filter (where v.status = 'verified') as verified_count,
      count(*) filter (where v.status = 'pending') as pending_count
    from public.professional_profiles p
    join public.professional_specialties s on s.professional_id = p.user_id and s.active
    left join public.verifications v using (professional_id, specialty_code)
    where private.is_staff() and (p_region is null or p.region = p_region)
      and (p_specialty is null or s.specialty_code = p_specialty)
      and (nullif(btrim(p_search), '') is null or position(lower(left(btrim(p_search), 100)) in lower(p.full_name || ' ' || p.commune)) > 0)
    group by p.user_id
  )
  select listed.*, count(*) over() from listed
  where p_verification is null or (p_verification = 'verified' and verified_count > 0)
    or (p_verification = 'pending' and pending_count > 0)
    or (p_verification = 'unverified' and verified_count = 0)
  order by full_name, user_id
  limit least(greatest(coalesce(p_limit, 20), 1), 100) offset greatest(coalesce(p_offset, 0), 0);
$$;

create function public.professional_verification_status(p_professional uuid) returns table (specialty_code text, status text)
language sql stable security definer set search_path = '' as $$
  select v.specialty_code, v.status from public.verifications v
  join public.professional_specialties s using (professional_id, specialty_code)
  where v.professional_id = p_professional and s.active and private.is_staff();
$$;

revoke all on function public.professional_directory(text,text,text,text,integer,integer),
  public.professional_verification_status(uuid) from public, anon, authenticated;
grant execute on function public.professional_directory(text,text,text,text,integer,integer),
  public.professional_verification_status(uuid) to authenticated;
