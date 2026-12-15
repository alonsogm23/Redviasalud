import { timingSafeEqual } from "node:crypto"
import { advancedPortal, siteUrl } from "@/lib/env"
import { eventLabels } from "@/lib/notification-copy"
import { serviceClient } from "@/lib/supabase/server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

function authorized(header: string | null) {
  const secret = process.env.CRON_SECRET
  if (!secret || !header) return false
  const received = Buffer.from(header)
  const expected = Buffer.from(`Bearer ${secret}`)
  return received.length === expected.length && timingSafeEqual(received, expected)
}

export async function GET(request: Request) {
  if (!authorized(request.headers.get("authorization"))) return Response.json({ error: "Unauthorized" }, { status: 401 })

  const supabase = serviceClient()
  if (!supabase) return Response.json({ error: "Database not configured" }, { status: 503 })
  const reminders = await supabase.rpc("queue_crm_reminders")
  if (reminders.error) return Response.json({ error: "Unable to process reminders" }, { status: 503 })

  const key = process.env.RESEND_API_KEY
  const from = process.env.REDVIA_MAIL_FROM
  const url = siteUrl()
  if (!key || !from || !url) return Response.json({ error: "Email delivery not configured" }, { status: 503 })

  const lease = crypto.randomUUID()
  const inbox = process.env.REDVIA_LEADS_TO?.trim()
  const [leads, invites, events] = await Promise.all([
    inbox ? supabase.rpc("claim_lead_emails", { p_lease: lease, p_limit: 6 }) : null,
    advancedPortal ? supabase.rpc("claim_business_emails", { p_lease: lease, p_limit: 4 }) : null,
    supabase.rpc("claim_notification_emails", { p_lease: lease, p_limit: 8 }),
  ])
  if (leads?.error || invites?.error || events.error) return Response.json({ error: "Unable to claim mail" }, { status: 503 })

  type Mail = { id: string; to: string; subject: string; text: string; finish: string }
  const messages: Mail[] = []
  for (const item of leads?.data ?? []) {
    messages.push({ id: item.id, to: inbox!, subject: "Nuevo interés en telemedicina · Redvia Salud",
      text: "Revisa la solicitud en el CRM privado: " + url + "/portal/crm/" + item.record_id, finish: "finish_lead_email" })
  }
  for (const item of invites?.data ?? []) {
    const team = item.purpose === "team"
    const destination = item.access_role === "center" ? "/registro?tipo=centro" : "/registro?tipo=profesional"
    messages.push({ id: item.id, to: item.email, subject: team ? "Invitación al equipo de Redvia Salud" : "Invitación a colaborar con Redvia Salud",
      text: team ? "Redvia te invita a su equipo. Ingresa con este correo o crea tu cuenta. En el resumen podrás activar el segundo factor y aceptar la invitación: " + url + "/ingresar" :
        "Si deseas continuar la colaboración, puedes crear voluntariamente tu cuenta con este correo: " + url + destination,
      finish: "finish_business_email" })
  }
  for (const item of events.data ?? []) {
    messages.push({ id: item.notification_id, to: item.email, subject: "Tienes una novedad en Redvia Salud",
      text: (eventLabels[item.kind] ?? "Tienes una actualización en el portal.") + "\nConsulta los detalles en " + url + "/portal/notificaciones", finish: "finish_notification_email" })
  }
  let delivered = 0
  let deferred = 0
  for (const mail of messages) {
    let sent = false
    try {
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", "Idempotency-Key": "redvia-event/" + mail.id },
        body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text }),
        cache: "no-store", signal: AbortSignal.timeout(2400),
      })
      sent = result.ok
    } catch { /* The lease and stable message ID allow another delivery attempt. */ }
    const result = await supabase.rpc(mail.finish, { p_id: mail.id, p_lease: lease, p_sent: sent })
    if (sent && !result.error) delivered++
    else deferred++
    if (messages.length > 1) await new Promise(resolve => setTimeout(resolve, 520))
  }
  return Response.json({ delivered, deferred, reminders: Number(reminders.data ?? 0), leadMailConfigured: Boolean(inbox) })
}
