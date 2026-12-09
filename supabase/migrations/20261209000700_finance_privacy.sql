-- Financial history survives withdrawal of consent. The center still sees amounts, while
-- the live directory identifiers follow the same presentation rules as the proposal.
create or replace view private.finance_report as
select m.*,c.id as center_id,c.name as center_name,
  case when visibility.named then i.professional_id end as professional_id,
  case when visibility.named then prof.full_name else 'Especialista del acuerdo' end as professional_name,t.fee_clp,
  coalesce((select sum(amount) from public.finance_payments pay where pay.settlement_id=m.id),0)::bigint as paid_clp
from public.finance_months m join public.billing_terms t on t.id=m.terms_id join public.agreements a on a.id=m.agreement_id
join public.proposals p on p.id=a.proposal_id join public.introductions i on i.id=p.introduction_id
join public.opportunities o on o.id=i.opportunity_id join public.centers c on c.id=o.center_id join public.professional_profiles prof on prof.user_id=i.professional_id
cross join lateral (select private.is_admin() or i.professional_id=auth.uid() or (i.consented_at is not null and i.approved_at is not null and i.revoked_at is null
  and private.is_verified(i.professional_id,o.specialty_code)) as named) visibility;

