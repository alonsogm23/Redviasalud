"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { advancedPortal } from "@/lib/env"
import { priorities, collaboration, modalities, regions, shifts, specialties } from "@/lib/catalog"
import { bounded, emailAddress, idSchema, input, invalid, saved, type FormState } from "@/lib/forms"
import { pages } from "@/lib/content"
import { serverSupabase } from "@/lib/supabase/server"

const text = (max: number) => bounded(0, max)
const emptyAsNull = (value: unknown) => value === "" || value === undefined ? null : value
const optionalId = z.preprocess(emptyAsNull, idSchema.nullable())
const integer = (max: number) => z.coerce.number().int().min(0).max(max)
const region = z.enum(regions.map(([code]) => code))
const specialty = z.enum(specialties.map(([code]) => code))
const modality = z.enum(modalities.map(([code]) => code))
const kind = z.enum(collaboration.map(([code]) => code))
const calendarDate = z.iso.date()
const bool = z.enum(["true", "false"]).transform((value) => value === "true")
const percentage = z.preprocess(emptyAsNull, z.coerce.number().min(0).max(100).nullable())

const slots = z.array(z.enum(shifts.map(([code]) => code))).max(14)
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).transform(value => value + "-01")

const termsSchema = z.object({
  schedule: slots,
  collaboration_kind: kind,
  fee_clp: z.preprocess(emptyAsNull, integer(1000000000).nullable()),
  commission_kind: z.enum(["none", "percent", "fixed"]),
  commission_value: z.preprocess(emptyAsNull, z.coerce.number().min(0).max(1000000000).nullable()),
  center_share: percentage,
  professional_share: percentage,
  redvia_share: percentage,
  payment_terms: bounded(5, 1800),
  notes: text(1500),
  start_date: calendarDate,
  end_date: z.preprocess(emptyAsNull, calendarDate.nullable()),
}).check(({ value, issues }) => {
  const { commission_kind: commission, commission_value: valueCLP } = value
  const validCommission = commission === "none" ? valueCLP === null : valueCLP !== null &&
    (commission === "percent" ? valueCLP <= 100 : Number.isInteger(valueCLP))
  const shares = [value.center_share, value.professional_share, value.redvia_share]
  const validShares = shares.every((share) => share === null) ||
    shares.every((share) => share !== null) && shares.reduce<number>((sum, share) => sum + Math.round((share ?? 0) * 100), 0) === 10000
  if (!validCommission || !validShares || (value.end_date && value.end_date < value.start_date)) {
    issues.push({ code: "custom", input: value, message: "Revisa la comisión, el reparto de porcentajes y la vigencia." })
  }
})

type Command = { name: string; params?: Record<string, unknown>; success?: string; location?: (id: string) => string }
function action<T extends z.ZodType>(
  schema: T, build: (values: z.output<T>) => Command,
) {
  return (value: unknown) => {
    const parsed = schema.safeParse(value)
    return parsed.success ? build(parsed.data) : null
  }
}

const commands = {
  preferences: action(z.object({ email: z.literal("on").optional() }),
    (v) => ({ name: "save_preferences", params: { p_email_notifications: v.email === "on" } })),
  notifications_read: action(z.object({}), () => ({ name: "mark_notifications_read" })),
  professional_save: action(z.object({
    existing: z.literal("true").optional(), full_name: bounded(3, 120), region, commune: bounded(2, 100), years: integer(80), bio: text(1800),
    modalities: z.array(modality).min(1).max(2), availability: z.array(z.enum(shifts.map(([code]) => code))).max(14),
    preferences: z.array(kind).max(4), specialties: z.array(specialty).min(1).max(12), discoverable: z.literal("on").optional(),
  }), (v) => ({ name: v.existing ? "update_professional_details" : "save_professional", params: {
    p_full_name: v.full_name, p_region: v.region, p_commune: v.commune, p_modalities: v.modalities, ...(v.existing ? {} : { p_availability: v.availability }),
    p_preferences: v.preferences, p_years: v.years, p_bio: v.bio, p_discoverable: v.discoverable === "on", p_specialties: v.specialties,
  } })),
  verification_request: action(z.object({ specialty, registry: z.string().trim().regex(/^\d{1,24}$/) }),
    (v) => ({ name: "request_verification", params: { p_specialty: v.specialty, p_registry_number: v.registry }, success: "Solicitud de verificación registrada." })),
  verification_review: action(z.object({ id: idSchema, specialty, submitted: z.iso.datetime({ offset: true }), status: z.enum(["verified", "rejected", "revoked"]), note: bounded(8, 1000) }),
    (v) => ({ name: "review_verification", params: { p_professional: v.id, p_specialty: v.specialty, p_submission: v.submitted, p_status: v.status, p_note: v.note } })),
  center_save: action(z.object({
    id: optionalId, name: bounded(3, 140), region, commune: bounded(2, 100), email: emailAddress, description: text(1600),
    modalities: z.array(modality).min(1).max(2), specialties: z.array(specialty).max(17),
  }), (v) => ({ name: "save_center", params: {
    p_id: v.id, p_name: v.name, p_region: v.region, p_commune: v.commune, p_modalities: v.modalities, p_email: v.email,
    p_description: v.description, p_specialties: v.specialties,
  }, location: v.id ? undefined : (id) => `/portal/perfil?centro=${id}` })),
  center_invite: action(z.object({ center: idSchema, email: emailAddress, access: z.enum(["editor", "viewer"]) }),
    (v) => ({ name: "invite_center_member", params: { p_center: v.center, p_email: v.email, p_access: v.access },
      success: "Invitación registrada. La persona podrá aceptarla al ingresar con ese correo como centro médico." })),
  center_invitation_accept: action(z.object({ id: idSchema }), (v) => ({ name: "accept_center_invitation", params: { p_id: v.id }, success: "Ahora tienes acceso al centro." })),
  center_invitation_revoke: action(z.object({ id: idSchema }), (v) => ({ name: "revoke_center_invitation", params: { p_id: v.id } })),
  center_member: action(z.object({ center: idSchema, id: idSchema, access: z.enum(["editor", "viewer", "remove"]) }),
    (v) => ({ name: "manage_center_member", params: { p_center: v.center, p_user: v.id, p_access: v.access } })),
  opportunity_save: action(z.object({
    id: optionalId, center: idSchema, title: bounded(5, 140), specialty, modality,
    schedule: z.array(z.enum(shifts.map(([code]) => code))).max(14),
    min_experience: integer(80), kind, description: bounded(12, 2400), requirements: text(1200),
  }), (v) => ({ name: "save_opportunity", params: {
    p_id: v.id, p_center: v.center, p_title: v.title, p_specialty: v.specialty, p_modality: v.modality,
    p_schedule: v.schedule, p_min_experience: v.min_experience, p_kind: v.kind, p_description: v.description, p_requirements: v.requirements,
  }, location: v.id ? undefined : (id) => `/portal/solicitudes/${id}` })),
  opportunity_status: action(z.object({ id: idSchema, status: z.enum(["draft", "submitted", "open", "paused", "closed"]), summary: bounded(15, 500).or(z.literal("")).optional() }),
    (v) => ({ name: "transition_opportunity", params: { p_id: v.id, p_status: v.status, p_summary: v.summary || null } })),
  interest: action(z.object({ id: idSchema, interested: bool }),
    (v) => ({ name: "set_interest", params: { p_opportunity: v.id, p_interested: v.interested } })),
  staff_invite: action(z.object({ id: idSchema, professional: idSchema }),
    (v) => ({ name: "invite_professional", params: { p_opportunity: v.id, p_professional: v.professional }, success: "Invitación enviada al portal profesional." })),
  consent: action(z.object({ id: idSchema, allow: bool }),
    (v) => ({ name: "set_introduction_consent", params: { p_id: v.id, p_allow: v.allow } })),
  presentation_approve: action(z.object({ id: idSchema }), (v) => ({ name: "approve_introduction", params: { p_id: v.id } })),
  proposal_issue: action(termsSchema.and(z.object({ id: idSchema })),
    ({ id, ...terms }) => ({ name: "issue_proposal", params: { p_introduction: id, p_terms: terms }, location: (proposal) => `/portal/propuestas/${proposal}` })),
  proposal_response: action(z.object({ id: idSchema, revision: integer(1000000), response: z.enum(["accept", "reject", "withdraw"]) }),
    (v) => ({ name: "respond_to_proposal", params: { p_id: v.id, p_revision: v.revision, p_response: v.response } })),
  proposal_counter: action(termsSchema.and(z.object({ id: idSchema, revision: integer(1000000) })),
    ({ id, revision, ...terms }) => ({ name: "respond_to_proposal", params: { p_id: id, p_revision: revision, p_response: "counter", p_terms: terms } })),
  proposal_message: action(z.object({ id: idSchema, body: bounded(2, 2000) }),
    (v) => ({ name: "post_proposal_message", params: { p_id: v.id, p_body: v.body }, success: "Mensaje enviado al hilo de colaboración." })),
  agreement_transition: action(z.object({ id: idSchema, status: z.enum(["active", "ended", "canceled"]) }),
    (v) => ({ name: "transition_agreement", params: { p_id: v.id, p_status: v.status } })),
  weekly_availability: action(z.object({ availability: slots }), v => ({ name: "save_weekly_availability", params: { p_slots: v.availability } })),
  crm_invite: action(z.object({ id: idSchema }), v => ({ name: "invite_business_contact", params: { p_record: v.id }, success: "Invitación voluntaria en cola de envío." })),
  business_revoke: action(z.object({ id: idSchema }), v => ({ name: "revoke_business_invite", params: { p_id: v.id } })),
  lead_retry: action(z.object({ id: idSchema }), v => ({ name: "retry_lead_notification", params: { p_id: v.id } })),
  team_invite: action(z.object({ email: emailAddress, role: z.enum(["admin","commercial"]) }), v => ({ name: "invite_business_contact", params: { p_email: v.email, p_role: v.role }, success: "Invitación al equipo en cola de envío." })),
  team_accept: action(z.object({ id: idSchema }), v => ({ name: "accept_staff_invitation", params: { p_id: v.id }, success: "Acceso al equipo activado." })),
  team_manage: action(z.object({ id: idSchema, role: z.enum(["admin","commercial","remove"]) }), v => ({ name: "manage_staff_access", params: { p_user: v.id, p_role: v.role } })),
  billing_terms: action(z.object({ id: idSchema, month, fee: integer(1000000000), model: z.enum(["shares","percent","fixed_month","fixed_visit","none"]),
    commission: z.coerce.number().min(0).max(1000000000).default(0), center: z.coerce.number().min(0).max(100), professional: percentage, basis: bounded(4,240) }),
    v => ({ name: "set_billing_terms", params: { p_agreement: v.id, p_month: v.month, p_fee: v.fee, p_model: v.model, p_commission: v.commission, p_center_pct: v.center, p_professional_pct: v.professional, p_basis: v.basis } })),
  volume: action(z.object({ id: idSchema, month, visits: integer(1000000), version: integer(2147483647) }),
    v => ({ name: "record_month", params: { p_agreement: v.id, p_month: v.month, p_visits: v.visits, p_version: v.version }, location: id => "/portal/finanzas/" + id })),
  approve_month: action(z.object({ id: idSchema, version: integer(2147483647) }), v => ({ name: "approve_month", params: { p_id: v.id, p_version: v.version } })),
  payment: action(z.object({ id: idSchema, party: z.enum(["center","professional","redvia"]), amount: integer(1e15).min(1), date: calendarDate, reference: bounded(2,100) }),
    v => ({ name: "record_payment", params: { p_id: v.id, p_beneficiary: v.party, p_amount: v.amount, p_paid_on: v.date, p_reference: v.reference } })),
  crm_update: action(z.object({
    id: idSchema, version: z.iso.datetime({ offset: true }),
    stage: z.enum(["new", "contacted", "qualified", "negotiating", "active", "inactive"]),
    owner: optionalId, name: text(140), contact: text(240), priority: z.enum(priorities.map(([code]) => code)),
    region: z.preprocess(emptyAsNull, region.nullable()), specialties: z.array(specialty).max(specialties.length),
    fee: z.preprocess(emptyAsNull, integer(1000000000).nullable()), commission: percentage,
  }), v => ({ name: "save_commercial_record", params: {
    p_id: v.id, p_version: v.version, p_stage: v.stage, p_owner: v.owner, p_name: v.name, p_contact: v.contact,
    p_priority: v.priority, p_region: v.region, p_specialties: v.specialties, p_fee: v.fee, p_commission: v.commission,
  } })),
  crm_activity: action(z.object({
    id: idSchema, kind: z.enum(["note", "call", "email", "meeting", "reminder"]), body: bounded(3, 2000),
    due: z.preprocess(emptyAsNull, calendarDate.nullable()),
  }).refine((value) => value.kind !== "reminder" || value.due !== null),
  (v) => ({ name: "add_crm_activity", params: { p_id: v.id, p_kind: v.kind, p_body: v.body, p_due: v.due } })),
  crm_complete: action(z.object({ id: idSchema }), (v) => ({ name: "complete_crm_activity", params: { p_id: v.id } })),
  contact_update: action(z.object({ id: idSchema, status: z.enum(["new", "contacted", "resolved"]) }),
    (v) => ({ name: "update_contact", params: { p_id: v.id, p_status: v.status } })),
  content_save: action(z.object({ slug: z.enum(Object.keys(pages)), title: bounded(4, 100), summary: bounded(12, 450), body: text(12000), published: z.literal("on").optional() }),
    (v) => ({ name: "save_content", params: { p_slug: v.slug, p_title: v.title, p_summary: v.summary, p_body: v.body, p_published: v.published === "on" } })),
}

const errors: Record<string, string> = {
  STALE_RECORD: "La ficha cambió. Recarga la página para revisar los datos antes de guardar.",
  INVALID_TERMS: "Utiliza hasta dos decimales para el porcentaje.",
  LOCKED_PERIOD: "La liquidación ya existe, cambió de versión o ya fue aprobada. Ábrela desde Finanzas.",
  BILLING_REQUIRED: "Primero registra las condiciones económicas vigentes para este mes.",
  INVALID_PERIOD: "Selecciona un mes de vigencia del acuerdo, hasta el mes actual.",
  PAYMENT_AMOUNT: "El importe debe ser positivo y no superar el saldo de esa parte.",
  PAYMENT_REFERENCE: "Esta referencia ya corresponde a otro pago de la misma parte.",
  COMMISSION_EXCEEDS_TOTAL: "La comisión supera el importe total del mes. Revisa las condiciones y el volumen.",
  MFA_REQUIRED: "Activa y verifica el segundo factor antes de aceptar.",
  FORBIDDEN: "Tu cuenta no tiene permiso para realizar este cambio.",
  INVALID_TRANSITION: "El estado cambió o esta acción ya no está disponible. Actualiza la página.",
  STALE_PROPOSAL: "Ya existe otra versión de la propuesta. Actualiza la página y revisa los términos vigentes.",
  CONSENT_REQUIRED: "La presentación requiere consentimiento activo, aprobación de Redvia y verificación vigente.",
  INCOMPATIBLE: "La oportunidad no está abierta o el perfil no cumple las condiciones para esta acción.",
  AGREEMENT_REQUIREMENTS: "Para activar el acuerdo, registra el documento firmado y comprueba su vigencia.",
  ALREADY_MEMBER: "Ese correo ya tiene acceso al centro.",
  REVIEW_EVIDENCE_REQUIRED: "Registra el resultado de la comprobación en la fuente oficial.",
}

export async function portalAction(intent: string, _: FormState, data: FormData): Promise<FormState> {
  if (!advancedPortal && !["crm_update", "crm_activity", "crm_complete", "contact_update", "lead_retry", "notifications_read", "preferences"].includes(intent)) {
    return invalid("Esta acción está desactivada.")
  }
  if (!Object.hasOwn(commands, intent)) return invalid("Acción inválida.")
  const choices = ["specialties", "modalities", "availability", "preferences", "schedule"]
  const command = commands[intent as keyof typeof commands]({
    ...input(data),
    ...Object.fromEntries(choices.map((key) => [key, [...new Set(data.getAll(key))]])),
  })
  if (!command) return invalid("Revisa los campos obligatorios, formatos y condiciones antes de guardar.")

  const supabase = await serverSupabase()
  if (!supabase) return invalid("El portal aún no está habilitado.")
  const { data: session } = await supabase.auth.getUser()
  if (!session.user?.email_confirmed_at) return invalid("Tu sesión terminó. Vuelve a ingresar.")
  const result = await supabase.rpc(command.name, command.params)
  if (result.error) {
    const message = errors[result.error.message] ?? (result.error.code === "42501" ? errors.FORBIDDEN : undefined)
    return invalid(message ?? "No pudimos guardar los cambios. Revisa los datos e inténtalo nuevamente.")
  }

  revalidatePath("/portal", "layout")
  if (command.name === "transition_opportunity") revalidatePath("/oportunidades")
  if (command.name === "save_content" && typeof command.params?.p_slug === "string") revalidatePath(`/${command.params.p_slug}`)
  if (command.location && typeof result.data === "string" && idSchema.safeParse(result.data).success) redirect(command.location(result.data))
  return saved(command.success)
}

export async function uploadAgreementDocument(_: FormState, data: FormData): Promise<FormState> {
  if (!advancedPortal) return invalid("Los acuerdos están deshabilitados.")
  const agreement = idSchema.safeParse(data.get("id"))
  const file = data.get("document")
  if (!agreement.success || !(file instanceof File) || file.type !== "application/pdf" || file.size < 8 || file.size > 3670016) {
    return invalid("Selecciona un documento PDF de hasta 3,5 MiB.")
  }
  if (await file.slice(0, 5).text() !== "%PDF-") return invalid("El archivo seleccionado no es un PDF válido.")

  const supabase = await serverSupabase()
  if (!supabase) return invalid("El portal aún no está habilitado.")
  const { data: session } = await supabase.auth.getUser()
  if (!session.user) return invalid("Tu sesión terminó. Vuelve a ingresar.")
  const path = `${agreement.data}/${crypto.randomUUID()}.pdf`
  const storage = supabase.storage.from("agreements")
  const upload = await storage.upload(path, file, { contentType: "application/pdf", cacheControl: "0", upsert: false })
  if (upload.error) return invalid("No pudimos cargar el documento. Revisa tus permisos y vuelve a intentarlo.")
  const name = file.name.replace(/[\u0000-\u001f\u007f/\\]/g, "").trim().slice(0, 160) || "Acuerdo.pdf"
  const attached = await supabase.rpc("attach_agreement_document", { p_agreement: agreement.data, p_path: path, p_name: name })
  if (attached.error) {
    await storage.remove([path])
    return invalid("No pudimos vincular el documento al acuerdo.")
  }
  revalidatePath("/portal/acuerdos")
  return saved("Documento vinculado al acuerdo.")
}
