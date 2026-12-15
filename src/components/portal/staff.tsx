import Link from "next/link"
import { relationships, ProspectTools, Enquiries } from "./prospects"
import { notFound } from "next/navigation"
import { ArrowRight, ExternalLink, Search } from "lucide-react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { advancedPortal } from "@/lib/env"
import { CheckGroup, Field, Input, Select, TextArea } from "@/components/ui/fields"
import { contactKinds, priorities, priorityLabel, date, dateOnly, dateTime, modalityLabel, regionLabel, regions, registryUrl, specialtyLabel, statusLabel } from "@/lib/catalog"
import { contactTopics, pages, type PageSlug } from "@/lib/content"
import { portalAction } from "@/lib/portal-actions"
import { eventLabels } from "@/lib/notification-copy"
import type { Center, ContactMessage, CrmActivity, EditorPage, Professional, Verification } from "@/lib/portal-data"
import { checked, type PortalSession } from "@/lib/portal-session"
import { ProfessionalDetails, specialtyChoices, type Params } from "@/components/portal/profiles"
import { DetailGrid, Empty, PageHeader, Pagination, Panel, QuickAction, RecordLink, Status, pageIndex } from "@/components/portal/shared"

const stages = ["new", "contacted", "qualified", "negotiating", "active", "inactive"]
const activities = [["note", "Nota"], ["call", "Llamada"], ["email", "Correo"], ["meeting", "Reunión"], ["reminder", "Recordatorio"]] as const
const activityNames = Object.fromEntries(activities)
const contactNames = Object.fromEntries(contactTopics)

function matchesParam(value: Params[string], keys: readonly string[]) {
  return typeof value === "string" && keys.includes(value) ? value : ""
}

function searchText(value: Params[string]) {
  return typeof value === "string" ? value.trim().slice(0, 100) : ""
}

function listPath(path: string, values: Record<string, string>) {
  const params = new URLSearchParams(Object.entries(values).filter(([, value]) => value))
  return params.size ? `${path}?${params}` : path
}

export async function CenterDirectory({ session, params }: { session: PortalSession; params: Params }) {
  const { client } = session
  const page = pageIndex(params.pagina)
  const size = 20
  const search = searchText(params.buscar)
  const region = matchesParam(params.region, regions.map(([code]) => code))
  let query = client.from("centers").select("*", { count: "exact" }).order("name").range(page * size, (page + 1) * size - 1)
  if (search) query = query.ilike("name", `%${search.replace(/[%_\\]/g, "\\$&")}%`)
  if (region) query = query.eq("region", region)
  const result = await query
  const records = (checked(result) ?? []) as Center[]
  return <>
    <PageHeader title="Centros médicos" description="Consulta las instituciones registradas, sus contactos y el contexto de cada búsqueda comercial." />
    <form className="mb-5 flex flex-wrap items-end gap-3" action="/portal/centros">
      <Field label="Nombre institucional"><Input name="buscar" defaultValue={search} maxLength={100} /></Field>
      <Field label="Región"><Select name="region" choices={regions} defaultValue={region} placeholder="Todas" /></Field>
      <Button type="submit" variant="outline"><Search aria-hidden="true" /> Filtrar</Button>
    </form>
    {records.length ? <div className="surface divide-y divide-line">{records.map((center) =>
      <RecordLink key={center.id} title={center.name} meta={`${center.commune}, ${regionLabel[center.region]}`} href={`/portal/centros/${center.id}`} />,
    )}</div> : <Empty title="No hay centros con estos filtros" />}
    <Pagination path={listPath("/portal/centros", { buscar: search, region })} count={result.count ?? 0} index={page} size={size} />
  </>
}

export async function StaffCenterDetail({ session, id }: { session: PortalSession; id: string }) {
  const { client } = session
  const center = checked(await client.from("centers").select("*").eq("id", id).maybeSingle()) as Center | null
  if (!center) notFound()
  const [crm, requests, specialties] = await Promise.all([
    client.from("crm_records").select("id,stage,contact_name").eq("center_id", id).maybeSingle(),
    client.from("opportunities").select("id,title,status,specialty_code").eq("center_id", id).order("updated_at", { ascending: false }).limit(50),
    client.from("center_specialties").select("specialty_code").eq("center_id", id),
  ])
  const record = checked(crm)
  return <>
    <PageHeader title={center.name} description={`${center.commune}, ${regionLabel[center.region]}`} back={["/portal/centros", "Volver al directorio"]}
      actions={record && <Button asChild><Link href={`/portal/crm/${record.id}`}>Abrir ficha CRM <ArrowRight aria-hidden="true" /></Link></Button>} />
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel title="Datos institucionales">
        <DetailGrid values={[
          ["Correo institucional", <a key="email" href={`mailto:${encodeURIComponent(center.business_email).replace("%40", "@")}`} className="text-accent underline">{center.business_email}</a>],
          ["Modalidades", center.modalities.map((mode) => modalityLabel[mode]).join(", ")],
          ["Especialidades", (checked(specialties) ?? []).map((item) => specialtyLabel[item.specialty_code]).join(", ") || "Sin especialidades registradas"],
          ["Estado comercial", record ? <Status key="stage" value={record.stage} /> : "Sin ficha comercial"],
          ["Contacto registrado", record?.contact_name || "Sin contacto registrado"],
        ]} />
        {center.description && <p className="mt-4 whitespace-pre-line border-t border-line pt-4 text-sm leading-6 text-muted">{center.description}</p>}
      </Panel>
      <Panel title="Solicitudes del centro">
        {(checked(requests) ?? []).length ? <div className="divide-y divide-line">{requests.data?.map((row) =>
          <RecordLink key={row.id} href={`/portal/solicitudes/${row.id}`} title={row.title} meta={specialtyLabel[row.specialty_code]} status={<Status value={row.status} />} />,
        )}</div> : <p className="text-sm text-muted">El centro todavía no ha creado solicitudes.</p>}
      </Panel>
    </div>
  </>
}

type DirectoryProfessional = {
  user_id: string; full_name: string; region: string; commune: string; years_experience: number; verified_count: number;
  pending_count: number; total: number;
}
export async function ProfessionalDirectory({ session, params }: { session: PortalSession; params: Params }) {
  const page = pageIndex(params.pagina)
  const size = 20
  const search = searchText(params.buscar)
  const region = matchesParam(params.region, regions.map(([code]) => code))
  const specialty = matchesParam(params.especialidad, specialtyChoices.map(([code]) => code))
  const verification = matchesParam(params.verificacion, ["verified", "pending", "unverified"])
  const result = await session.client.rpc("professional_directory", {
    p_search: search, p_region: region || null, p_specialty: specialty || null, p_verification: verification || null,
    p_offset: page * size, p_limit: size,
  })
  const records = (checked(result) ?? []) as DirectoryProfessional[]
  return <>
    <PageHeader title="Profesionales" description="Revisa perfiles, especialidades, disponibilidad y estado de verificación." />
    <form className="mb-5 flex flex-wrap items-end gap-3" action="/portal/profesionales">
      <Field label="Nombre o comuna"><Input name="buscar" defaultValue={search} maxLength={100} /></Field>
      <Field label="Región"><Select name="region" choices={regions} defaultValue={region} placeholder="Todas" /></Field>
      <Field label="Especialidad"><Select name="especialidad" choices={specialtyChoices} defaultValue={specialty} placeholder="Todas" /></Field>
      <Field label="Verificación"><Select name="verificacion" choices={[["verified", "Con verificación"], ["pending", "Con solicitudes pendientes"], ["unverified", "Sin especialidades verificadas"]]} defaultValue={verification} placeholder="Todas" /></Field>
      <Button type="submit" variant="outline"><Search aria-hidden="true" /> Filtrar</Button>
    </form>
    {records.length ? <div className="surface divide-y divide-line">{records.map((person) =>
      <RecordLink key={person.user_id} title={person.full_name}
        meta={`${person.commune}, ${regionLabel[person.region]} · ${person.years_experience} años de experiencia`}
        href={`/portal/profesionales/${person.user_id}`} status={<Status value={person.verified_count ? "verified" : "pending"}
          label={person.verified_count ? `${person.verified_count} especialidad(es) verificada(s)` : person.pending_count ? "En revisión" : "Sin verificación"} />} />,
    )}</div> : <Empty title="No hay profesionales con estos filtros" />}
    <Pagination path={listPath("/portal/profesionales", { buscar: search, region, especialidad: specialty, verificacion: verification })} count={records[0]?.total ?? 0} index={page} size={size} />
  </>
}

export async function StaffProfessionalDetail({ session, id }: { session: PortalSession; id: string }) {
  const { client, admin } = session
  const profile = checked(await client.from("professional_profiles").select("*").eq("user_id", id).maybeSingle()) as Professional | null
  if (!profile) notFound()
  const [specialties, summaries, evidence, crm] = await Promise.all([
    client.from("professional_specialties").select("specialty_code").eq("professional_id", id).eq("active", true),
    client.rpc("professional_verification_status", { p_professional: id }),
    admin ? client.from("verifications").select("*").eq("professional_id", id) : null,
    client.from("crm_records").select("id").eq("professional_id", id).maybeSingle(),
  ])
  const codes = (checked(specialties) ?? []).map((item) => item.specialty_code as string)
  const status = new Map(((checked(summaries) ?? []) as { specialty_code: string; status: string }[]).map((row) => [row.specialty_code, row.status]))
  const reviews = new Map(((evidence ? checked(evidence) ?? [] : []) as Verification[]).map((row) => [row.specialty_code, row]))
  const record = checked(crm)
  return <>
    <PageHeader title={profile.full_name} description="Perfil profesional" back={["/portal/profesionales", "Volver al directorio"]}
      actions={record && <Button asChild variant="outline"><Link href={`/portal/crm/${record.id}`}>Abrir ficha CRM <ArrowRight aria-hidden="true" /></Link></Button>} />
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel title="Datos y disponibilidad"><ProfessionalDetails profile={profile} codes={codes} /></Panel>
      <Panel title="Verificación en el registro oficial">
        {admin && <p className="mb-4 text-sm leading-6 text-muted">Abre el RNPI y compara el nombre, la inscripción, la habilitación y la especialidad. Registra el resultado de la comprobación y su referencia. Evita copiar identificadores personales innecesarios.</p>}
        {admin && <Button asChild variant="outline" className="mb-4"><a target="_blank" rel="noreferrer" href={registryUrl}>Abrir RNPI <ExternalLink aria-hidden="true" /></a></Button>}
        <div className="grid gap-3">
          {codes.map((code) => {
            const review = reviews.get(code)
            return <article className="rounded-xl border border-line p-4" key={code}>
              <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-sm font-extrabold">{specialtyLabel[code]}</h3>
                <Status value={status.get(code) ?? "draft"} label={status.has(code) ? undefined : "Sin solicitud"} /></div>
              {review && <p className="mt-2 text-sm text-muted">N.º de inscripción: {review.registry_number}</p>}
              {review?.checked_at && <p className="mt-2 text-xs text-muted">Revisión: {date.format(new Date(review.checked_at))}</p>}
              {review?.review_note && <p className="mt-2 text-sm text-muted">{review.review_note}</p>}
              {admin && review && ["pending", "verified"].includes(review.status) && <ActionForm className="mt-4" action={portalAction.bind(null, "verification_review")} submit="Registrar resultado">
                <input type="hidden" name="id" value={id} /><input type="hidden" name="specialty" value={code} />
                <input type="hidden" name="submitted" value={review.submitted_at} />
                <Field label="Resultado"><Select name="status" choices={review.status === "verified" ? [["revoked", "Revocar verificación"]] : [["", "Seleccionar resultado"], ["verified", "Coincide y está habilitado"], ["rejected", "No se pudo verificar"]]} required /></Field>
                <Field label="Referencia y motivo" hint="Registra la referencia consultada y el resultado que sustenta la decisión."><TextArea name="note" minLength={8} maxLength={1000} required /></Field>
              </ActionForm>}
            </article>
          })}
        </div>
      </Panel>
    </div>
  </>
}

type DirectoryRecord = {
  id: string; name: string; kind: string; relationship: string; email: string; source: string; obtained_on: string | null;
  stage: string; assigned_to: string | null; center_id: string | null; professional_id: string | null;
  region: string | null; specialties: string[]; priority: string; fee_clp: number | null; commission_pct: number | null; updated_at: string;
  contact_name: string; contact_channel: string; next_action: string | null; due_date: string | null;
}

export async function CrmPage({ session, params }: { session: PortalSession; params: Params }) {
  const stage = matchesParam(params.estado, stages)
  const kind = matchesParam(params.tipo, contactKinds.map(([code]) => code))
  const region = matchesParam(params.region, Object.keys(regionLabel))
  const specialty = matchesParam(params.especialidad, Object.keys(specialtyLabel))
  const priority = matchesParam(params.prioridad, Object.keys(priorityLabel))
  const relationship = matchesParam(params.vinculo, Object.keys(relationships))
  const search = searchText(params.buscar)
  const page = pageIndex(params.pagina)
  const size = 20
  const [result, owners] = await Promise.all([
    session.client.rpc("commercial_directory", {
      p_stage: stage || null, p_relationship: relationship || null, p_search: search,
      p_kind: kind || null, p_region: region || null, p_specialty: specialty || null, p_priority: priority || null,
    }, { count: "exact" }).range(page * size, (page + 1) * size - 1),
    session.client.rpc("list_staff"),
  ])
  const records = (checked(result) ?? []) as DirectoryRecord[]
  const team = new Map(((checked(owners) ?? []) as { id: string; display_name: string }[]).map(row => [row.id, row.display_name]))
  const filters = { buscar: search, estado: stage, vinculo: relationship, tipo: kind, region, especialidad: specialty, prioridad: priority }
  return <>
    <PageHeader title="CRM comercial" description="Desde el primer interés en telemedicina hasta el acuerdo. Consulta cada contacto, su responsable y el próximo paso."
      actions={session.admin && <Button asChild variant="outline"><a href={listPath("/portal/exportaciones/crm", filters)}>Exportar selección</a></Button>} />
    <ProspectTools />
    <form className="mb-5 flex flex-wrap items-end gap-3" action="/portal/crm">
      <Field label="Nombre o correo"><Input name="buscar" defaultValue={search} maxLength={100} /></Field>
      <Field label="Directorio"><Select name="tipo" choices={contactKinds} defaultValue={kind} placeholder="Todos" /></Field>
      <Field label="Región"><Select name="region" choices={regions} defaultValue={region} placeholder="Todas" /></Field>
      <Field label="Especialidad"><Select name="especialidad" choices={specialtyChoices} defaultValue={specialty} placeholder="Todas" /></Field>
      <Field label="Prioridad"><Select name="prioridad" choices={priorities} defaultValue={priority} placeholder="Todas" /></Field>
      <Field label="Relación"><Select name="vinculo" choices={Object.entries(relationships)} defaultValue={relationship} placeholder="Todas" /></Field>
      <Field label="Etapa"><Select name="estado" choices={stages.map(value => [value, statusLabel[value]])} defaultValue={stage} placeholder="Todas" /></Field>
      <Button type="submit" variant="outline">Filtrar</Button>
      <Link href="/portal/crm" className="py-2 text-sm font-bold text-accent underline">Limpiar filtros</Link>
    </form>
    {records.length ? <div className="surface divide-y divide-line">{records.map(item =>
      <RecordLink key={item.id} href={"/portal/crm/" + item.id} title={item.name} meta={[item.kind === "center" ? "Centro médico" : "Especialista", relationships[item.relationship],
        item.region && regionLabel[item.region], item.specialties.map(code => specialtyLabel[code]).join(", "),
        "Prioridad " + priorityLabel[item.priority].toLowerCase(), team.get(item.assigned_to ?? "") ?? "Sin responsable",
        item.next_action && item.due_date ? dateOnly(item.due_date) + " · " + item.next_action : ""].filter(Boolean).join(" · ")} status={<Status value={item.stage} />} />)}</div> :
      <Empty title="No hay contactos con estos filtros">Puedes crear una ficha o consultar los contactos recibidos desde la web.</Empty>}
    <Pagination path={listPath("/portal/crm", filters)} count={result.count ?? 0} index={page} size={size} />
  </>
}

export async function CrmDetail({ session, id }: { session: PortalSession; id: string }) {
  const { client } = session
  const record = checked(await client.rpc("commercial_directory").eq("id", id).maybeSingle()) as DirectoryRecord | null
  if (!record) notFound()
  const [items, team] = await Promise.all([
    client.from("crm_activities").select("*").eq("record_id", id).order("created_at", { ascending: false }).limit(100),
    client.rpc("list_staff"),
  ])
  const history = (checked(items) ?? []) as CrmActivity[]
  const assignable = ((checked(team) ?? []) as { id: string; display_name: string }[])
  const teamNames = new Map(assignable.map((row) => [row.id, row.display_name]))
  const parent = record.center_id ? `/portal/centros/${record.center_id}` : `/portal/profesionales/${record.professional_id}`
  return <>
    <PageHeader title={record.name} description={(record.kind === "center" ? "Centro médico" : "Especialista") + " · " + relationships[record.relationship]} back={["/portal/crm", "Volver al CRM"]}
      actions={advancedPortal && record.relationship !== "prospect" && <Button asChild variant="outline"><Link href={parent}>Ver directorio <ArrowRight aria-hidden="true" /></Link></Button>} />
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel title="Origen del contacto" className="lg:col-span-2"><DetailGrid values={[["Correo", record.email], ["Fuente", record.source], ["Fecha de obtención", record.obtained_on ? dateOnly(record.obtained_on) : "Registro en el portal"], ["Próxima acción", record.next_action ?? "Sin programar"]]} /></Panel>
      <Enquiries session={session} id={id} prospect={record.relationship === "prospect"} />
      <Panel title="Seguimiento comercial">
        <ActionForm action={portalAction.bind(null, "crm_update")} submit="Guardar ficha comercial">
          <input type="hidden" name="id" value={id} />
          <Field label="Etapa"><Select name="stage" choices={stages.map((value) => [value, statusLabel[value]])} defaultValue={record.stage} required /></Field>
          <input type="hidden" name="version" value={record.updated_at} />
          <Field label="Prioridad"><Select name="priority" choices={priorities} defaultValue={record.priority} required /></Field>
          <Field label="Región"><Select name="region" choices={regions} defaultValue={record.region ?? ""} placeholder="Por definir" /></Field>
          <details>
            <summary className="cursor-pointer text-sm font-bold text-accent">Especialidades · {record.specialties.map(code => specialtyLabel[code]).join(", ") || "Por definir"}</summary>
            <CheckGroup name="specialties" legend="Especialidades de la ficha" choices={specialtyChoices} selected={record.specialties} />
          </details>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Arancel por consulta (CLP)"><Input type="number" name="fee" min="0" max="1000000000" step="1" defaultValue={record.fee_clp ?? ""} /></Field>
            <Field label="Comisión Redvia (%)"><Input type="number" name="commission" min="0" max="100" step="0.01" defaultValue={record.commission_pct ?? ""} /></Field>
          </div>
          <Field label="Responsable en Redvia"><Select name="owner" choices={assignable.map((row) => [row.id, row.display_name])} defaultValue={record.assigned_to ?? ""} placeholder="Sin responsable" /></Field>
          <Field label="Persona de contacto"><Input name="name" defaultValue={record.contact_name} maxLength={140} /></Field>
          <Field label="Canal o datos de contacto"><Input name="contact" defaultValue={record.contact_channel} maxLength={240} /></Field>
        </ActionForm>
      </Panel>
      <Panel title="Registrar actividad">
        <ActionForm action={portalAction.bind(null, "crm_activity")} submit="Guardar actividad">
          <input type="hidden" name="id" value={id} />
          <Field label="Tipo de actividad"><Select name="kind" choices={activities} required /></Field>
          <p className="text-sm text-muted">Registra solo gestiones comerciales. Omite información de pacientes y datos clínicos.</p>
          <Field label="Detalle"><TextArea name="body" minLength={3} maxLength={2000} required /></Field>
          <Field label="Fecha de seguimiento" hint="Obligatoria para recordatorios."><Input name="due" type="date" /></Field>
        </ActionForm>
      </Panel>
      <Panel title="Historial de contactos y notas" className="lg:col-span-2">
        {history.length ? <div className="divide-y divide-line">{history.map((item) => <article className="grid gap-2 py-4" key={item.id}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-extrabold">{activityNames[item.kind]}</h3>
            <p className="text-xs text-muted">{teamNames.get(item.author_id) ?? "Equipo Redvia"} · {date.format(new Date(item.created_at))}</p>
            {item.completed_at && <Status value="resolved" label="Completada" />}
          </div>
          <p className="whitespace-pre-line text-sm leading-6 text-muted">{item.body}</p>
          {item.due_date && <p className="text-sm font-bold">Seguimiento: {dateOnly(item.due_date)}</p>}
          {item.due_date && !item.completed_at && <QuickAction intent="crm_complete" data={{ id: item.id }} submit="Marcar como completada" />}
        </article>)}</div> : <p className="text-sm text-muted">Todavía no hay actividades para este contacto.</p>}
      </Panel>
    </div>
  </>
}

export async function ContactsPage({ session, params }: { session: PortalSession; params: Params }) {
  const states = ["new", "contacted", "resolved"]
  const status = matchesParam(params.estado, states)
  const page = pageIndex(params.pagina)
  const size = 12
  let query = session.client.from("contact_messages").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(page * size, (page + 1) * size - 1)
  if (status) query = query.eq("status", status)
  const result = await query
  const messages = (checked(result) ?? []) as ContactMessage[]
  return <>
    <PageHeader title="Bandeja de contacto" description="Consulta los mensajes recibidos desde el sitio y registra su seguimiento." />
    <form className="mb-5 flex flex-wrap items-end gap-3" action="/portal/contactos">
      <Field label="Estado"><Select name="estado" choices={states.map((value) => [value, statusLabel[value]])} defaultValue={status} placeholder="Todos" /></Field>
      <Button type="submit" variant="outline">Filtrar</Button>
    </form>
    {messages.length ? <div className="grid gap-4 lg:grid-cols-2">{messages.map((item) => <Panel key={item.id} title={item.name}>
      <div className="flex flex-wrap items-center gap-2"><Status value={item.status} /><p className="text-sm text-muted">{contactNames[item.topic]} · {date.format(new Date(item.created_at))}</p></div>
      <a href={`mailto:${encodeURIComponent(item.email).replace("%40", "@")}`} className="mt-3 inline-block break-all text-sm font-bold text-accent underline">{item.email}</a>
      <p className="my-4 whitespace-pre-line text-sm leading-6 text-muted">{item.message}</p>
      <ActionForm action={portalAction.bind(null, "contact_update")} submit="Guardar estado" compact>
        <input type="hidden" name="id" value={item.id} />
        <Field label="Estado del mensaje"><Select name="status" choices={states.map((value) => [value, statusLabel[value]])} defaultValue={item.status} /></Field>
      </ActionForm>
    </Panel>)}</div> : <Empty title="No hay mensajes con estos filtros" />}
    <Pagination path={listPath("/portal/contactos", { estado: status })} count={result.count ?? 0} index={page} size={size} />
  </>
}

export async function ContentPage({ session, params }: { session: PortalSession; params: Params }) {
  const slug = (matchesParam(params.pagina_web, Object.keys(pages)) || "como-funciona") as PageSlug
  const result = await session.client.from("content_pages").select("*").eq("slug", slug).maybeSingle()
  const content = checked(result) as EditorPage | null
  return <>
    <PageHeader title="Contenido web" description="Edita las páginas informativas. El contenido publicado se muestra en el sitio público." />
    <form className="mb-5 flex flex-wrap items-end gap-3" action="/portal/contenido">
      <Field label="Página"><Select name="pagina_web" choices={Object.entries(pages).map(([key, page]) => [key, page.title])} defaultValue={slug} /></Field>
      <Button type="submit" variant="outline">Seleccionar página</Button>
    </form>
    <Panel title={pages[slug].title} className="max-w-3xl">
      <ActionForm key={slug} action={portalAction.bind(null, "content_save")} submit="Guardar contenido">
        <input type="hidden" name="slug" value={slug} />
        <Field label="Título"><Input name="title" defaultValue={content?.title ?? pages[slug].title} minLength={4} maxLength={100} required /></Field>
        <Field label="Resumen"><TextArea name="summary" defaultValue={content?.summary ?? pages[slug].summary} minLength={12} maxLength={450} required /></Field>
        <Field label="Cuerpo en texto plano" hint="Si está vacío, se muestra el contenido base de la página."><TextArea name="body" defaultValue={content?.body} rows={7} maxLength={12000} /></Field>
        <label className="flex items-start gap-2 text-sm text-muted"><input className="mt-0.5 size-4 accent-accent" type="checkbox" name="published" defaultChecked={content?.published ?? false} /> Publicar esta versión</label>
      </ActionForm>
    </Panel>
  </>
}

export async function AuditPage({ session, params }: { session: PortalSession; params: Params }) {
  const page = pageIndex(params.pagina)
  const size = 40
  const { client } = session
  const result = await client.from("audit_events").select("id,event,entity,entity_id,actor_id,occurred_at", { count: "exact" })
    .order("id", { ascending: false }).range(page * size, (page + 1) * size - 1)
  const entries = checked(result) ?? []
  const ids = [...new Set(entries.flatMap(({ actor_id }) => actor_id ? [actor_id as string] : []))]
  const actorResults = ids.length ? await client.from("profiles").select("id,display_name").in("id", ids) : null
  const actors = new Map((actorResults ? checked(actorResults) ?? [] : []).map((actor) => [actor.id, actor.display_name]))
  return <>
    <PageHeader title="Auditoría" description="Registro de cambios de cuenta, autorizaciones, verificaciones y operaciones comerciales." />
    {entries.length ? <Panel><ol className="divide-y divide-line">
      {entries.map((entry) => <li key={entry.id} className="py-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-extrabold">{eventLabels[entry.event] ?? entry.event}</h2>
          <time className="text-xs text-muted" dateTime={entry.occurred_at}>{dateTime.format(new Date(entry.occurred_at))}</time>
        </div>
        <p className="mt-1 text-sm text-muted">{entry.actor_id ? actors.get(entry.actor_id) ?? "Cuenta Redvia" : "Proceso automático"}</p>
        <details className="mt-2 text-xs text-muted">
          <summary className="w-fit cursor-pointer font-bold text-accent">Referencia del evento</summary>
          <p className="mt-1 break-all font-mono">{entry.entity_id}</p>
        </details>
      </li>)}
    </ol></Panel> : <Empty title="Aún no hay eventos de auditoría" />}
    <Pagination path="/portal/auditoria" count={result.count ?? 0} index={page} size={size} />
  </>
}
