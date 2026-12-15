import { ActionForm } from "@/components/action-form"
import { Field, Input, Select } from "@/components/ui/fields"
import { createProspect, importProspects } from "@/lib/crm-actions"
import { advancedPortal } from "@/lib/env"
import { contactKinds, dateOnly, dateTime, priorities, regions, regionLabel, specialties, specialtyLabel } from "@/lib/catalog"
import { checked, type PortalSession } from "@/lib/portal-session"
import { DetailGrid, Panel, QuickAction } from "./shared"

export const relationships: Record<string, string> = { prospect: "Prospecto", registered: "Registrado", verified: "Especialista verificado" }

export function ProspectTools() {
  return <div className="mb-6 grid items-start gap-3 lg:grid-cols-2">
    <details className="surface p-4"><summary className="cursor-pointer font-bold text-accent">Crear prospecto</summary>
      <ActionForm className="mt-4" action={createProspect} submit="Crear ficha">
        <Field label="Tipo de contacto"><Select name="kind" choices={contactKinds} required /></Field>
        <Field label="Institución o nombre completo"><Input name="name" minLength={2} maxLength={140} required /></Field>
        <Field label="Correo de contacto"><Input name="email" type="email" maxLength={254} required /></Field>
        <Field label="Región del prospecto"><Select name="region" choices={regions} placeholder="Por definir" /></Field>
        <Field label="Especialidad del prospecto"><Select name="specialty" choices={specialties.map(([code, label]) => [code, label])} placeholder="Por definir" /></Field>
        <Field label="Prioridad inicial"><Select name="priority" choices={priorities} defaultValue="normal" /></Field>
        <Field label="Fuente del contacto"><Input name="source" minLength={2} maxLength={160} placeholder="Ej. Reunión solicitada por el centro" required /></Field>
        <Field label="Fecha de obtención"><Input name="obtained_on" type="date" required /></Field>
      </ActionForm>
    </details>
    <details className="surface p-4"><summary className="cursor-pointer font-bold text-accent">Importar contactos</summary>
      <p className="my-3 text-sm text-muted">Usa las columnas tipo, nombre, correo, fuente y fecha. Indica centro o especialista y una fecha AAAA-MM-DD. Puedes agregar region, especialidad y prioridad (alta, normal o baja). Se conservan las fichas existentes. Incluye solo contactos comerciales autorizados, sin información clínica.</p>
      <ActionForm action={importProspects} submit="Importar al CRM">
        <Field label="Archivo CSV o Excel" hint="Hasta 500 contactos y 1 MiB. En Excel se utiliza la primera hoja."><Input name="file" type="file" accept=".csv,.xlsx" required /></Field>
      </ActionForm>
    </details>
  </div>
}

export async function Enquiries({ session, id, prospect }: { session: PortalSession; id: string; prospect: boolean }) {
  const [leads, invites] = await Promise.all([
    session.client.from("lead_enquiries").select("id,kind,name,contact_person,location,region,email,phone,specialties,availability,consent_version,received_at,sent_at,attempts").eq("record_id", id).order("received_at", { ascending: false }).limit(50),
    session.client.from("business_invitations").select("id,email,sent_at,accepted_at,revoked_at,expires_at,attempts").eq("record_id", id).order("created_at", { ascending: false }).limit(8),
  ])
  const submissions = checked(leads) ?? []
  const invitations = checked(invites) ?? []
  const active = invitations.find(i => !i.accepted_at && !i.revoked_at && new Date(i.expires_at) > new Date() && i.attempts < 6)
  return <>
    {submissions.length > 0 && <Panel title="Interés en telemedicina" className="lg:col-span-2"><div className="grid gap-4">
      {submissions.map(e => <article key={e.id} className="rounded-xl border border-line p-4"><h3 className="mb-3 font-bold">{e.name} · {dateTime.format(new Date(e.received_at))}</h3>
        <DetailGrid values={[
          ["Persona de contacto", e.contact_person], ["Región", regionLabel[e.region] ?? "Sin indicar"], ["Comuna o ubicación", e.location], ["Correo", e.email], ["Teléfono", e.phone],
          ["Especialidades", (e.specialties as string[]).map(s => specialtyLabel[s] ?? s).join(", ")],
          ...(e.availability ? [["Disponibilidad online", e.availability] as [string,string]] : []),
          ["Autorización de contacto", "Aceptada · " + e.consent_version], ["Aviso al equipo", e.sent_at ? "Aceptado por el proveedor de correo" : e.attempts >= 8 ? "Requiere reintento" : "En cola"],
        ]} />
        {session.admin && !e.sent_at && e.attempts >= 8 && <QuickAction intent="lead_retry" data={{ id: e.id }} submit="Reintentar aviso al equipo" />}
      </article>)}</div></Panel>}
    {advancedPortal && (prospect || invitations.length > 0) && <Panel title="Invitación al portal" className="lg:col-span-2">
      {prospect && <p className="mb-3 text-sm text-muted">Cuando el contacto quiera avanzar, envíale una invitación voluntaria para crear su cuenta y completar el perfil. El historial seguirá en esta ficha.</p>}
      {invitations.map(i => <p className="mb-2 break-words text-sm" key={i.id}>{i.email} · {i.accepted_at ? "Registro vinculado" : i.revoked_at ? "Revocada" : new Date(i.expires_at) <= new Date() ? "Vencida" : i.sent_at ? "Enviada" : i.attempts >= 6 ? "Entrega pendiente de reintento" : "En cola"} · vence el {dateOnly(i.expires_at.slice(0,10))}</p>)}
      {prospect && (active ? <QuickAction intent="business_revoke" data={{ id: active.id }} submit="Revocar invitación" /> : <QuickAction intent="crm_invite" data={{ id }} submit="Invitar a registrarse" />)}
    </Panel>}
  </>
}

