import { timingSafeEqual } from "node:crypto"
import { siteUrl } from "@/lib/env"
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
  const { data, error } = await supabase.rpc("claim_notification_emails", { p_lease: lease, p_limit: 20 })
  if (error) return Response.json({ error: "Unable to claim notifications" }, { status: 503 })

  const notifications = (data ?? []) as { notification_id: string; email: string; kind: string }[]
  let delivered = 0
  let deferred = 0

  // Keep the worker below the default Resend request rate and bound per-message waits.
  for (const notification of notifications) {
    let sent = false
    try {
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `redvia-event/${notification.notification_id}`,
        },
        body: JSON.stringify({
          from,
          to: [notification.email],
          subject: "Tienes una novedad en Redvia Salud",
          text: `${eventLabels[notification.kind] ?? "Tienes una actualización en el portal."}\nConsulta los detalles en ${url}/portal/notificaciones`,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(2400),
      })
      sent = result.ok
    } catch {
      // The outbox will retry the same event with the same idempotency key.
    }
    const result = await supabase.rpc("finish_notification_email", { p_id: notification.notification_id, p_lease: lease, p_sent: sent })
    if (sent && !result.error) delivered++
    else deferred++
    if (notifications.length > 1) await new Promise((resolve) => setTimeout(resolve, 220))
  }

  return Response.json({ delivered, deferred, reminders: Number(reminders.data ?? 0) })
}
