alter table public.agreements add column closed_at timestamptz;
update public.agreements a set closed_at=(select max(e.occurred_at) from public.audit_events e where e.entity='agreement'
  and e.entity_id=a.id and e.event in ('agreement_ended','agreement_canceled')) where a.status in ('ended','canceled');
create function private.date_agreement_close() returns trigger language plpgsql set search_path='' as $$
begin
  if new.status in ('ended','canceled') and old.status<>new.status then new.closed_at:=now(); end if;
  return new;
end $$;
create trigger date_agreement_close before update of status on public.agreements for each row execute function private.date_agreement_close();

create table public.billing_terms (
  id uuid primary key default gen_random_uuid(), agreement_id uuid not null references public.agreements(id),
  effective_month date not null check(isfinite(effective_month) and extract(day from effective_month)=1),
  fee_clp integer not null check(fee_clp between 0 and 1000000000),
  model text not null check(model in ('shares','percent','fixed_month','fixed_visit','none')),
  commission numeric(12,2) not null, center_pct numeric(5,2) not null check(center_pct between 0 and 100),
  professional_pct numeric(5,2), basis text not null check(length(btrim(basis)) between 4 and 240),
  recorded_by uuid not null references public.profiles(id), recorded_at timestamptz not null default now(),
  unique(agreement_id,effective_month), unique(id,agreement_id),
  check((model in ('shares','none') and commission=0) or (model='percent' and commission between 0 and 100)
    or (model in ('fixed_visit','fixed_month') and commission between 0 and 1000000000 and commission=trunc(commission))),
  check((model='shares' and professional_pct is not null and professional_pct between 0 and 100 and professional_pct+center_pct<=100)
    or (model<>'shares' and professional_pct is null))
);
create table public.finance_months (
  id uuid primary key default gen_random_uuid(), agreement_id uuid not null references public.agreements(id),
  terms_id uuid not null, period date not null check(isfinite(period) and extract(day from period)=1),
  visits integer not null check(visits between 0 and 1000000), gross bigint not null check(gross>=0),
  center_clp bigint not null check(center_clp>=0), professional_clp bigint not null check(professional_clp>=0), redvia_clp bigint not null check(redvia_clp>=0),
  state text not null default 'review' check(state in ('review','receivable','paid')), version integer not null default 1,
  updated_at timestamptz not null default now(), unique(agreement_id,period), check(gross=center_clp+professional_clp+redvia_clp),
  foreign key(terms_id,agreement_id) references public.billing_terms(id,agreement_id)
);
create table public.finance_payments (
  id uuid primary key default gen_random_uuid(), settlement_id uuid not null references public.finance_months(id),
  beneficiary text not null check(beneficiary in ('center','professional','redvia')), amount bigint not null check(amount>0),
  paid_on date not null check(isfinite(paid_on)), reference text not null check(length(btrim(reference)) between 2 and 100),
  recorded_by uuid not null references public.profiles(id), recorded_at timestamptz not null default now()
);
create unique index payment_reference on public.finance_payments(settlement_id,beneficiary,lower(btrim(reference)));
create index finance_period on public.finance_months(period,state);
create function private.finance_access(p_agreement uuid,p_write boolean default false) returns boolean language sql stable security definer set search_path='' as $$
  select private.is_admin() or exists(select 1 from public.agreements a join public.proposals p on p.id=a.proposal_id
    join public.introductions i on i.id=p.introduction_id join public.opportunities o on o.id=i.opportunity_id
    where a.id=p_agreement and ((private.role_of()='center' and private.center_access(o.center_id,p_write))
      or (not p_write and private.role_of()='professional' and i.professional_id=auth.uid())))
$$;
revoke all on function private.finance_access(uuid,boolean) from public,anon,authenticated;
grant execute on function private.finance_access(uuid,boolean) to authenticated;
alter table public.billing_terms enable row level security;
alter table public.finance_months enable row level security;
alter table public.finance_payments enable row level security;
revoke all on public.billing_terms,public.finance_months,public.finance_payments from public,anon,authenticated;
grant select on public.billing_terms,public.finance_months,public.finance_payments to authenticated;
create policy agreement_billing_read on public.billing_terms for select to authenticated using(private.finance_access(agreement_id));
create policy monthly_read on public.finance_months for select to authenticated using(private.finance_access(agreement_id));
create policy payments_read on public.finance_payments for select to authenticated using(exists(select 1 from public.finance_months m where m.id=settlement_id));

create function public.set_billing_terms(p_agreement uuid,p_month date,p_fee int,p_model text,p_commission numeric,
  p_center_pct numeric,p_professional_pct numeric,p_basis text) returns void language plpgsql security definer set search_path='' as $$
declare next_month date;
begin
  if not private.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  perform 1 from public.agreements where id=p_agreement and activated_at is not null for update;
  if not found then raise exception 'AGREEMENT_REQUIREMENTS'; end if;
  select min(t.effective_month) into next_month from public.billing_terms t where t.agreement_id=p_agreement and t.effective_month>p_month;
  if exists(select 1 from public.finance_months m where m.agreement_id=p_agreement and m.period>=p_month and (next_month is null or m.period<next_month)) then raise exception 'LOCKED_PERIOD'; end if;
  insert into public.billing_terms(agreement_id,effective_month,fee_clp,model,commission,center_pct,professional_pct,basis,recorded_by)
    values(p_agreement,p_month,p_fee,p_model,p_commission,p_center_pct,p_professional_pct,btrim(p_basis),auth.uid())
    on conflict(agreement_id,effective_month) do update set fee_clp=excluded.fee_clp,model=excluded.model,commission=excluded.commission,
      center_pct=excluded.center_pct,professional_pct=excluded.professional_pct,basis=excluded.basis,recorded_by=excluded.recorded_by,recorded_at=now();
  perform private.audit('agreement',p_agreement,'billing_terms_saved');
end $$;

create function public.record_month(p_agreement uuid,p_month date,p_visits int,p_version int default 0)
returns uuid language plpgsql security definer set search_path='' as $$
declare agreement public.agreements; revision public.proposal_revisions; terms public.billing_terms; existing public.finance_months;
  total bigint; redvia bigint; center_amount bigint; result uuid; today date:=(now() at time zone 'America/Santiago')::date;
begin
  if not private.finance_access(p_agreement,true) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into agreement from public.agreements where id=p_agreement for update;
  select * into revision from public.proposal_revisions where (proposal_id,proposal_revisions.revision)=(agreement.proposal_id,agreement.revision);
  if p_month is null or not isfinite(p_month) or extract(day from p_month)<>1 or p_month>today or p_visits is null or p_visits not between 0 and 1000000
    or agreement.activated_at is null or (p_month+interval '1 month')::date<=greatest(revision.start_date,(agreement.activated_at at time zone 'America/Santiago')::date)
    or p_month>revision.end_date or (agreement.status in ('ended','canceled') and (agreement.closed_at is null or p_month>(agreement.closed_at at time zone 'America/Santiago')::date))
    then raise exception 'INVALID_PERIOD'; end if;
  select * into existing from public.finance_months where agreement_id=p_agreement and period=p_month for update;
  if found and (existing.state<>'review' or p_version is distinct from existing.version) then raise exception 'LOCKED_PERIOD'; end if;
  select * into terms from public.billing_terms where agreement_id=p_agreement and effective_month<=p_month order by effective_month desc limit 1;
  if not found then raise exception 'BILLING_REQUIRED'; end if;
  total:=p_visits::bigint*terms.fee_clp;
  redvia:=case terms.model when 'shares' then round(total*(100-terms.center_pct-terms.professional_pct)/100)
    when 'percent' then round(total*terms.commission/100) when 'fixed_month' then terms.commission
    when 'fixed_visit' then p_visits*terms.commission else 0 end;
  if redvia>total then raise exception 'COMMISSION_EXCEEDS_TOTAL'; end if;
  center_amount:=case when terms.model='shares' then least(total-redvia,round(total*terms.center_pct/100)) else round((total-redvia)*terms.center_pct/100) end;
  insert into public.finance_months(agreement_id,period,terms_id,visits,gross,center_clp,professional_clp,redvia_clp)
    values(p_agreement,p_month,terms.id,p_visits,total,center_amount,total-redvia-center_amount,redvia)
    on conflict(agreement_id,period) do update set visits=excluded.visits,gross=excluded.gross,center_clp=excluded.center_clp,
      professional_clp=excluded.professional_clp,redvia_clp=excluded.redvia_clp,terms_id=excluded.terms_id,version=finance_months.version+1,updated_at=now()
    returning id into result;
  perform private.audit('settlement',result,'volume_recorded'); return result;
end $$;

create function public.approve_month(p_id uuid,p_version int) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  update public.finance_months set state=case when gross=0 then 'paid' else 'receivable' end,version=version+1,updated_at=now()
    where id=p_id and state='review' and version=p_version;
  if not found then raise exception 'LOCKED_PERIOD'; end if;
  perform private.audit('settlement',p_id,'settlement_approved');
end $$;
create function public.record_payment(p_id uuid,p_beneficiary text,p_amount bigint,p_paid_on date,p_reference text)
returns void language plpgsql security definer set search_path='' as $$
declare ledger public.finance_months; previous public.finance_payments; due bigint; received bigint;
begin
  if not private.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into ledger from public.finance_months where id=p_id for update;
  if not found then raise exception 'INVALID_TRANSITION'; end if;
  select * into previous from public.finance_payments where settlement_id=p_id and beneficiary=p_beneficiary and lower(btrim(reference))=lower(btrim(p_reference));
  if found then
    if previous.amount=p_amount and previous.paid_on=p_paid_on then return; end if;
    raise exception 'PAYMENT_REFERENCE';
  end if;
  if ledger.state<>'receivable' or p_paid_on<ledger.period or p_paid_on>(now() at time zone 'America/Santiago')::date then raise exception 'INVALID_TRANSITION'; end if;
  due:=case p_beneficiary when 'center' then ledger.center_clp when 'professional' then ledger.professional_clp when 'redvia' then ledger.redvia_clp end;
  select coalesce(sum(amount),0) into received from public.finance_payments where settlement_id=p_id and beneficiary=p_beneficiary;
  if p_amount is null or p_amount<=0 or due is null or p_amount>due-received then raise exception 'PAYMENT_AMOUNT'; end if;
  insert into public.finance_payments(settlement_id,beneficiary,amount,paid_on,reference,recorded_by) values(p_id,p_beneficiary,p_amount,p_paid_on,btrim(p_reference),auth.uid());
  update public.finance_months set state=case when gross=(select sum(amount) from public.finance_payments where settlement_id=p_id) then 'paid' else 'receivable' end,
    updated_at=now(),version=version+1 where id=p_id;
  perform private.audit('settlement',p_id,'payment_recorded');
end $$;

create view private.finance_report as
select m.*,c.id as center_id,c.name as center_name,i.professional_id,prof.full_name as professional_name,t.fee_clp,
  coalesce((select sum(amount) from public.finance_payments pay where pay.settlement_id=m.id),0)::bigint as paid_clp
from public.finance_months m join public.billing_terms t on t.id=m.terms_id join public.agreements a on a.id=m.agreement_id
join public.proposals p on p.id=a.proposal_id join public.introductions i on i.id=p.introduction_id
join public.opportunities o on o.id=i.opportunity_id join public.centers c on c.id=o.center_id join public.professional_profiles prof on prof.user_id=i.professional_id;
revoke all on private.finance_report from public,anon,authenticated;
create function public.finance_report(p_month date default null,p_center uuid default null,p_professional uuid default null)
returns setof private.finance_report language sql stable security definer set search_path='' as $$
  select r.* from private.finance_report r where private.finance_access(r.agreement_id)
    and (p_month is null or r.period=p_month) and (p_center is null or r.center_id=p_center) and (p_professional is null or r.professional_id=p_professional)
  order by r.period desc,r.center_name,r.professional_name,r.id
$$;
revoke all on function private.date_agreement_close(),public.set_billing_terms(uuid,date,int,text,numeric,numeric,numeric,text),public.record_month(uuid,date,int,int),
 public.approve_month(uuid,int),public.record_payment(uuid,text,bigint,date,text),public.finance_report(date,uuid,uuid) from public,anon,authenticated;
grant execute on function public.set_billing_terms(uuid,date,int,text,numeric,numeric,numeric,text),public.record_month(uuid,date,int,int),
 public.approve_month(uuid,int),public.record_payment(uuid,text,bigint,date,text),public.finance_report(date,uuid,uuid) to authenticated;

