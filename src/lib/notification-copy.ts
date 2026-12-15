export const eventLabels: Record<string, string> = {
  web_interest_received: "Nuevo interés en telemedicina",
  prospect_created: "Prospecto creado",
  prospect_registered: "Prospecto vinculado a una cuenta",
  business_invited: "Invitación voluntaria registrada",
  profile_saved: "Perfil profesional actualizado",
  center_saved: "Perfil institucional actualizado",
  verification_requested: "Verificación solicitada",
  verification_verified: "Especialidad verificada",
  verification_rejected: "Se necesitan cambios en una verificación",
  verification_revoked: "Verificación revocada",
  opportunity_saved: "Solicitud guardada",
  opportunity_submitted: "Solicitud enviada para revisión",
  opportunity_open: "Redvia habilitó una solicitud",
  opportunity_draft: "Redvia devolvió una solicitud a borrador",
  opportunity_paused: "Solicitud pausada",
  opportunity_closed: "Solicitud cerrada",
  interest_registered: "Interés registrado",
  interest_removed: "Interés retirado",
  professional_invited: "Invitación a una oportunidad de colaboración",
  consent_granted: "Consentimiento de presentación otorgado",
  consent_revoked: "Consentimiento de presentación retirado",
  introduction_approved: "Redvia aprobó una presentación",
  proposal_message: "Nuevo mensaje en una propuesta",
  proposal_sent: "Nueva propuesta de colaboración",
  proposal_countered: "Nueva versión de una propuesta",
  proposal_party_accepted: "Una de las partes aceptó una propuesta",
  proposal_accepted: "Las partes aceptaron una propuesta",
  proposal_rejected: "Propuesta rechazada",
  proposal_withdrawn: "Propuesta retirada",
  agreement_created: "Acuerdo registrado",
  agreement_active: "Acuerdo activado",
  agreement_ended: "Acuerdo finalizado",
  agreement_canceled: "Acuerdo cancelado",
  agreement_document_added: "Documento añadido a un acuerdo",
  contact_received: "Nuevo mensaje de contacto",
  contact_contacted: "Consulta marcada como contactada",
  contact_resolved: "Consulta resuelta",
  team_invited: "Invitación de equipo creada",
  team_joined: "Nuevo integrante de un centro",
  team_invitation_revoked: "Invitación de equipo revocada",
  team_access_changed: "Acceso al centro actualizado",
  crm_reminder_due: "Tienes una actividad comercial por revisar",
  crm_updated: "Ficha comercial actualizada",
  crm_activity_added: "Actividad comercial registrada",
  crm_activity_completed: "Actividad comercial completada",
  content_saved: "Contenido web actualizado",
}

export function notificationDestination(kind: string, role: string, advanced = true) {
  if (!advanced && kind !== "contact_received" && kind !== "web_interest_received" && !kind.startsWith("crm_")) return "/portal"
  if (kind.startsWith("proposal_")) return "/portal/propuestas"
  if (kind.startsWith("agreement_")) return "/portal/acuerdos"
  if (kind.startsWith("verification_") && role === "professional") return "/portal/perfil"
  if (kind === "web_interest_received" || kind === "crm_reminder_due") return "/portal/crm"
  if (kind === "contact_received") return "/portal/contactos"
  if (kind.startsWith("opportunity_") || kind === "introduction_approved" && role === "center") return "/portal/solicitudes"
  if (role === "professional") return "/portal/invitaciones"
  return "/portal"
}
