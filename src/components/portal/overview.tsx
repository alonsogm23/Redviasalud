import { advancedPortal } from "@/lib/env"
import { PendingWork, TeamInvitation } from "./operations"
import Link from "next/link"
import { Activity, ArrowRight, Bell, Building2, ClipboardList, Handshake, Stethoscope } from "lucide-react"
import { Button } from "@/components/ui/button"
import { date, dateOnly } from "@/lib/catalog"
import { eventLabels, notificationDestination } from "@/lib/notification-copy"
import type { CrmActivity, Metrics, Notification } from "@/lib/portal-data"
import { checked, type PortalSession } from "@/lib/portal-session"
import { Empty, PageHeader, Panel, QuickAction, RecordLink } from "@/components/portal/shared"

function Metric({ label, value, icon: Icon }: { label: string; value: number | string; icon: typeof Activity }) {
  return <div className="surface p-4 sm:p-5">
    <span className="icon-tile" aria-hidden="true"><Icon /></span>
    <p className="mt-4 font-heading text-3xl font-extrabold tracking-tight">{new Intl.NumberFormat("es-CL").format(typeof value === "number" ? value : Number(value))}{typeof value === "string" && "%"}</p>
    <p className="mt-1 text-sm font-bold text-muted">{label}</p>
  </div>
}

async function readMetrics({ client }: PortalSession) {
  const result = await client.rpc("business_metrics").single()
  return checked(result) as Metrics
}

export async function BusinessStats({ session }: { session: PortalSession }) {
  const metrics = await readMetrics(session)
  const conversion = metrics.proposals ? Math.round(metrics.accepted_proposals / metrics.proposals * 1000) / 10 : 0
  return <>
    <PageHeader title="Estadísticas del negocio" description="Indicadores agregados de la actividad comercial registrada en Redvia." />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Metric label="Centros registrados" value={metrics.centers} icon={Building2} />
      <Metric label="Centros activos en CRM" value={metrics.active_centers} icon={Building2} />
      <Metric label="Profesionales con perfil" value={metrics.professionals} icon={Stethoscope} />
      <Metric label="Profesionales verificados" value={metrics.verified_professionals} icon={Stethoscope} />
      <Metric label="Solicitudes enviadas" value={metrics.requests} icon={ClipboardList} />
      <Metric label="Solicitudes abiertas" value={metrics.open_requests} icon={ClipboardList} />
      <Metric label="Propuestas emitidas" value={metrics.proposals} icon={Handshake} />
      <Metric label="Acuerdos activos y vigentes" value={metrics.active_agreements} icon={Handshake} />
      <Metric label="Propuestas aceptadas" value={String(conversion)} icon={Activity} />
    </div>
    <p className="mt-5 text-sm text-muted">La conversión corresponde a las propuestas aceptadas por ambas partes sobre el total de propuestas emitidas.</p>
  </>
}

async function CommercialOverview({ client }: PortalSession) {
  const [stats, incoming, upcoming] = await Promise.all([
    client.rpc("commercial_metrics"),
    client.from("lead_enquiries").select("id,record_id,name,received_at,kind").order("received_at", { ascending: false }).limit(8),
    client.from("crm_activities").select("id,record_id,body,due_date").not("due_date", "is", null)
      .is("completed_at", null).order("due_date").limit(8),
  ])
  const metrics = checked(stats) as Record<string, number>
  const enquiries = checked(incoming) ?? []
  const reminders = checked(upcoming) ?? []
  const indicators = [
    ["centers", "Centros médicos", "/portal/crm?tipo=center"],
    ["professionals", "Especialistas", "/portal/crm?tipo=professional"],
    ["enquiries", "Solicitudes web acumuladas", "#solicitudes"],
    ["messages", "Mensajes sin revisar", "/portal/contactos?estado=new"],
    ["new", "Contactos nuevos", "/portal/crm?estado=new"],
    ["negotiating", "En negociación", "/portal/crm?estado=negotiating"],
    ["active", "Activos", "/portal/crm?estado=active"],
    ["due", "Seguimientos de hoy o vencidos", "#seguimientos"],
  ]
  return <>
    <PageHeader title="Resumen comercial" description="Consulta las solicitudes recibidas y organiza los próximos contactos."
      actions={<Button asChild><Link href="/portal/crm">Abrir directorio <ArrowRight aria-hidden="true" /></Link></Button>} />
    <div className="grid grid-cols-2 gap-x-6 xl:grid-cols-4">
      {indicators.map(([key, label, href]) => <Link key={key} href={href} className="border-t border-line py-5 hover:text-accent">
        <span className="block text-3xl font-semibold tabular-nums">{metrics[key].toLocaleString("es-CL")}</span>
        <span className="text-sm">{label}</span>
      </Link>)}
    </div>
    <div className="mt-7 grid items-start gap-5 lg:grid-cols-2">
      <section id="solicitudes"><Panel title="Últimas solicitudes">
        {enquiries.length ? <div className="divide-y divide-line">{enquiries.map(item => <RecordLink key={item.id}
          href={`/portal/crm/${item.record_id}`} title={item.name}
          meta={`${item.kind === "center" ? "Centro médico" : "Especialista"} · ${date.format(new Date(item.received_at))}`} />)}</div>
          : <p>Aún no hay solicitudes.</p>}
      </Panel></section>
      <section id="seguimientos"><Panel title="Próximos seguimientos">
        {reminders.length ? <div className="divide-y divide-line">{reminders.map(item => <RecordLink key={item.id}
          href={`/portal/crm/${item.record_id}`} title={item.body} meta={dateOnly(item.due_date)} />)}</div>
          : <p>No hay recordatorios pendientes.</p>}
      </Panel></section>
    </div>
  </>
}

export async function Overview({ session }: { session: PortalSession }) {
  if (session.staff && !advancedPortal) return <CommercialOverview {...session} />
  const { client, profile, role, staff } = session
  const notifications = client.from("notifications").select("*").order("occurred_at", { ascending: false }).limit(5)
  const isCenter = role === "center"
  const firstName = profile.display_name.split(/\s+/)[0]
  let metrics: [string, number, typeof Activity][]
  let reminders: CrmActivity[] = []

  if (staff) {
    const [stats, pending] = await Promise.all([
      readMetrics(session),
      client.from("crm_activities").select("*").not("due_date", "is", null).is("completed_at", null).order("due_date").limit(6),
    ])
    reminders = (checked(pending) ?? []) as CrmActivity[]
    metrics = [["Centros registrados", stats.centers, Building2], ["Perfiles profesionales", stats.professionals, Stethoscope], ["Solicitudes abiertas", stats.open_requests, ClipboardList], ["Acuerdos vigentes", stats.active_agreements, Handshake]]
  } else {
    const [primary, proposals, agreements] = await Promise.all([
      isCenter ? client.from("opportunities").select("id", { count: "exact", head: true }).eq("status", "open") :
        client.from("introductions").select("id", { count: "exact", head: true }).is("revoked_at", null),
      client.from("proposals").select("id", { count: "exact", head: true }).in("status", ["sent", "negotiating"]),
      client.from("agreements").select("id", { count: "exact", head: true }).eq("status", "active"),
    ])
    for (const result of [primary, proposals, agreements]) checked(result)
    metrics = [[isCenter ? "Solicitudes abiertas" : "Invitaciones recibidas", primary.count ?? 0, ClipboardList], ["Propuestas en curso", proposals.count ?? 0, Handshake], ["Acuerdos marcados activos", agreements.count ?? 0, Activity]]
  }
  const events = (checked(await notifications) ?? []) as Notification[]
  const next = staff ? "/portal/solicitudes" : isCenter ? "/portal/solicitudes?nuevo=1" : "/portal/oportunidades"
  return <>
    <PageHeader title={`Hola, ${firstName}`} description={staff ? "Gestiona las búsquedas, presentaciones y acuerdos de Redvia Salud." : "Consulta la actividad reciente y las colaboraciones de tu cuenta."} actions={
      <Button asChild><Link href={next}>{staff ? "Revisar solicitudes" : isCenter ? "Crear solicitud" : "Explorar oportunidades"} <ArrowRight aria-hidden="true" /></Link></Button>
    } />
    {!staff && <TeamInvitation session={session} />}
    <PendingWork session={session} />
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {metrics.map(([label, value, icon]) => <Metric key={label} label={label} value={value} icon={icon} />)}
    </div>
    <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
      <Panel title="Actividad reciente">
        {events.length ? <div className="divide-y divide-line">{events.map((event) => <RecordLink
          key={event.id} href={notificationDestination(event.kind, role)} title={eventLabels[event.kind] ?? "Actividad en tu cuenta"}
          meta={date.format(new Date(event.occurred_at))} />)}</div> : <p className="flex items-center gap-2 text-sm text-muted"><Bell size={17} aria-hidden="true" /> Aún no tienes notificaciones.</p>}
      </Panel>
      {staff ? <Panel title="Próximas actividades de CRM">
        {reminders.length ? <div className="divide-y divide-line">{reminders.map((item) => <RecordLink
          key={item.id} href={`/portal/crm/${item.record_id}`} title={item.body} meta={item.due_date ? dateOnly(item.due_date) : undefined} />)}</div> : <p className="text-sm text-muted">No hay recordatorios pendientes.</p>}
      </Panel> : <Panel title={isCenter ? "Perfil de tu centro" : "Tu perfil profesional"}>
        <p className="mb-4 text-sm leading-6 text-muted">{isCenter
          ? "Mantén al día la ubicación, las modalidades de atención y el contacto de tu institución para crear solicitudes."
          : "Agrega especialidades verificables, experiencia y disponibilidad para encontrar búsquedas compatibles."}</p>
        <Button asChild variant="outline"><Link href="/portal/perfil">Gestionar perfil <ArrowRight aria-hidden="true" /></Link></Button>
      </Panel>}
    </div>
  </>
}

export async function NotificationsPage({ session }: { session: PortalSession }) {
  const events = (checked(await session.client.from("notifications").select("*").order("occurred_at", { ascending: false }).limit(100)) ?? []) as Notification[]
  return <>
    <PageHeader title="Notificaciones" description="Novedades de tu cuenta y de tus colaboraciones." actions={
      events.some((notice) => !notice.read_at) && <QuickAction intent="notifications_read" submit="Marcar todas como leídas" />
    } />
    {events.length ? <div className="surface divide-y divide-line">{events.map((item) =>
      <RecordLink key={item.id} href={notificationDestination(item.kind, session.role, advancedPortal)} title={eventLabels[item.kind] ?? "Actualización de tu cuenta"}
        meta={date.format(new Date(item.occurred_at))}
        status={!item.read_at && <span className="rounded-full bg-mint px-2 py-1 text-xs font-bold text-accent">Sin leer</span>} />,
    )}</div> : <Empty title="Aún no tienes notificaciones">Las actualizaciones del portal aparecerán aquí.</Empty>}
  </>
}
