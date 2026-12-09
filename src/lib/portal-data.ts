export type Center = {
  id: string; name: string; region: string; commune: string; modalities: string[];
  business_email: string; description: string; updated_at: string;
}
export type Membership = { center_id: string; role: "owner" | "editor" | "viewer"; user_id: string; joined_at: string }
export type CenterWithAccess = Center & { access: Membership["role"] }

export type Professional = {
  user_id: string; full_name: string; region: string; commune: string; modalities: string[];
  availability: string[]; preferences: string[]; years_experience: number; bio: string; discoverable: boolean;
}
export type Verification = {
  professional_id: string; specialty_code: string; registry_number: string; status: string;
  submitted_at: string; checked_at: string | null; review_note: string | null;
}

export type Opportunity = {
  id: string; center_id: string; title: string; specialty_code: string; modality: string; region: string; commune: string;
  schedule: string[]; min_experience: number; collaboration_kind: string; description: string; requirements: string;
  status: string; public_summary: string | null; created_at: string; updated_at: string;
}
export type CompatibleOpportunity = Pick<Opportunity, "id" | "specialty_code" | "modality" | "region" | "commune" | "schedule" | "min_experience" | "collaboration_kind"> & {
  summary: string | null; score: number; interested: boolean;
}
export type Match = {
  professional_id: string; full_name: string; region: string; commune: string; years_experience: number; verified: boolean;
  same_region: boolean; same_commune: boolean; schedule_fit: boolean; preference_fit: boolean; score: number; interested: boolean;
  introduction_id: string | null; consented_at: string | null; approved_at: string | null; revoked_at: string | null; proposal_id: string | null;
}
export type Introduction = {
  id: string; organization: string; specialty_code: string; modality: string; commune: string; status: string;
  consented_at: string | null; approved_at: string | null; revoked_at: string | null;
}
export type SharedProfile = {
  introduction_id: string; opportunity_id: string; title: string; full_name: string;
  specialty_code: string; region: string; commune: string; years_experience: number; approved_at: string;
}

export type TimelineEvent = { event: string; occurred_at: string; id?: number; entity?: string }
export type Notification = { id: string; kind: string; occurred_at: string; read_at: string | null }
export type Proposal = {
  id: string; introduction_id: string; current_revision: number; status: string; center_accepted_at: string | null;
  professional_accepted_at: string | null; updated_at: string;
}
export type ProposalMessage = {
  id: string; proposal_id: string; author_side: "center" | "professional" | "staff"; body: string; created_at: string;
}
export type ProposalContext = {
  proposal_id: string; opportunity_id: string; center_id: string; specialty_code: string; center_name: string;
  professional_name: string | null; modality: string; can_edit: boolean; can_issue: boolean;
}
export type Terms = {
  schedule?: string[] | null;
  proposal_id: string; revision: number; offered_at: string; collaboration_kind: string; fee_clp: number | null;
  commission_kind: string; commission_value: number | null; center_share: number | null;
  professional_share: number | null; redvia_share: number | null; payment_terms: string; notes: string;
  start_date: string; end_date: string | null;
}
export type Agreement = {
  id: string; proposal_id: string; revision: number; status: string; created_at: string; activated_at: string | null;
}
export type AgreementDocument = { id: string; name: string; agreement_id: string; object_path: string; created_at: string }

export type CrmRecord = {
  id: string; center_id: string | null; professional_id: string | null; stage: string; assigned_to: string | null;
  contact_name: string; contact_channel: string; updated_at: string;
}
export type CrmActivity = { id: string; record_id: string; kind: string; body: string; due_date: string | null; completed_at: string | null; created_at: string; author_id: string }
export type EditorPage = { slug: string; title: string; summary: string; body: string; published: boolean }
export type ContactMessage = { id: string; name: string; email: string; topic: string; message: string; status: string; created_at: string }
export type Metrics = {
  centers: number; active_centers: number; professionals: number; verified_professionals: number; requests: number;
  open_requests: number; proposals: number; accepted_proposals: number; active_agreements: number;
}
