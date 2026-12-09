import { RequestWizard } from "./request-wizard"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, Plus } from "lucide-react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { CheckGroup, Field, Input, Select, TextArea } from "@/components/ui/fields"
import { collaboration, collaborationLabel, modalityLabel, modalities, regionLabel, shifts, specialtyLabel, statusLabel } from "@/lib/catalog"
import { portalAction } from "@/lib/portal-actions"
import type { Center, CompatibleOpportunity, Introduction, Match, Membership, Opportunity, SharedProfile, TimelineEvent } from "@/lib/portal-data"
import { checked, type PortalSession } from "@/lib/portal-session"
import { CenterSelector, myCenters, selectCenter, specialtyChoices, type Params } from "@/components/portal/profiles"
import { DetailGrid, Empty, PageHeader, Pagination, Panel, QuickAction, RecordLink, Status, Timeline, pageIndex } from "@/components/portal/shared"
import { TermsForm } from "@/components/portal/proposals"

const opportunityStates = ["draft", "submitted", "open", "paused", "closed"]
const blockNames = Object.fromEntries(shifts)

function OpportunityForm({ center, opportunity }: { center: Center; opportunity?: Opportunity }) {
  return <ActionForm action={portalAction.bind(null, "opportunity_save")} submit={opportunity ? "Guardar borrador" : "Crear borrador"}>
    <input type="hidden" name="center" value={center.id} />
    <input type="hidden" name="id" value={opportunity?.id ?? ""} />
    <p className="text-sm text-muted">Ubicación: {center.commune}, {regionLabel[center.region]}. Actualízala desde el perfil institucional.</p>
    <Field label="Título de la solicitud"><Input name="title" defaultValue={opportunity?.title} maxLength={140} minLength={5} required placeholder="Ej. Especialista para agenda ambulatoria" /></Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Especialidad requerida"><Select name="specialty" choices={specialtyChoices} defaultValue={opportunity?.specialty_code ?? ""} placeholder="Selecciona especialidad" required /></Field>
      <Field label="Modalidad de atención"><Select name="modality" choices={modalities.filter(([mode]) => center.modalities.includes(mode) || opportunity?.modality === mode)} defaultValue={opportunity?.modality} required /></Field>
      <Field label="Forma de colaboración"><Select name="kind" choices={collaboration} defaultValue={opportunity?.collaboration_kind} required /></Field>
      <Field label="Años mínimos de experiencia"><Input name="min_experience" type="number" defaultValue={opportunity?.min_experience ?? 0} min={0} max={80} required /></Field>
    </div>
    <CheckGroup name="schedule" legend="Bloques de atención (opcional)" choices={shifts} selected={opportunity?.schedule} />
    <Field label="Descripción y condiciones de colaboración">
      <TextArea name="description" defaultValue={opportunity?.description} minLength={12} maxLength={2400} required placeholder="Indica la necesidad de tu centro y las condiciones iniciales de la colaboración." />
    </Field>
    <Field label="Otros requisitos" hint="Redvia revisa manualmente estos antecedentes."><TextArea name="requirements" defaultValue={opportunity?.requirements} maxLength={1200} /></Field>
  </ActionForm>
}

export async function Requests({ session, params }: { session: PortalSession; params: Params }) {
  const { client, staff } = session
  const centers = staff ? [] : await myCenters(session)
  const creating = !staff && params.nuevo === "1"
  const centerChoices = creating ? centers.filter((center) => center.access !== "viewer") : centers
  const chosenCenter = staff ? undefined : selectCenter(centerChoices, params.centro)
  const status = typeof params.estado === "string" && opportunityStates.includes(params.estado) ? params.estado : ""
  const page = pageIndex(params.pagina)
  const size = 20

  if (creating) return <>
    <PageHeader title="Nueva solicitud" description="Define la búsqueda para que el equipo de Redvia pueda revisar las condiciones y encontrar profesionales compatibles." back={["/portal/solicitudes", "Volver a solicitudes"]} />
    <CenterSelector centers={centerChoices} active={chosenCenter?.id} path="/portal/solicitudes" extra={["nuevo", "1"]} />
    {chosenCenter ? <Panel title={chosenCenter.name} className="max-w-3xl"><RequestWizard key={chosenCenter.id} center={chosenCenter.id} modes={chosenCenter.modalities} /></Panel> :
      <Empty title="Necesitas acceso de gestión a un centro" action={<Button asChild><Link href="/portal/perfil">Ir a mi perfil institucional</Link></Button>}>Registra tu centro o solicita permiso a su titular.</Empty>}
  </>

  let query = client.from("opportunities").select("*", { count: "exact" }).order("updated_at", { ascending: false }).range(page * size, (page + 1) * size - 1)
  if (chosenCenter) query = query.eq("center_id", chosenCenter.id)
  if (status) query = query.eq("status", status)
  const result = await query
  const records = (checked(result) ?? []) as Opportunity[]
  const ownerIds = [...new Set(records.map((row) => row.center_id))]
  const ownerResults = staff && ownerIds.length ? await client.from("centers").select("id,name").in("id", ownerIds) : null
  const ownerNames = new Map((ownerResults ? checked(ownerResults) ?? [] : centers).map(({ id, name }) => [id, name]))
  const search = new URLSearchParams()
  if (status) search.set("estado", status)
  if (chosenCenter) search.set("centro", chosenCenter.id)

  return <>
    <PageHeader title="Solicitudes" description={staff ? "Revisa necesidades de centros, coincidencias y publicaciones." : "Crea y sigue las búsquedas de tu centro médico."} actions={!staff &&
      <Button asChild><Link href="/portal/solicitudes?nuevo=1"><Plus aria-hidden="true" /> Nueva solicitud</Link></Button>
    } />
    <form action="/portal/solicitudes" className="mb-5 flex flex-wrap items-end gap-3">
      {centers.length > 1 && <Field label="Centro médico"><Select name="centro" choices={centers.map((center) => [center.id, center.name])} defaultValue={chosenCenter?.id} /></Field>}
      <Field label="Estado"><Select name="estado" choices={opportunityStates.map((value) => [value, statusLabel[value]])} defaultValue={status} placeholder="Todos" /></Field>
      <Button type="submit" variant="outline">Filtrar</Button>
    </form>
    {records.length ? <div className="surface divide-y divide-line">{records.map((item) =>
      <RecordLink key={item.id} href={`/portal/solicitudes/${item.id}`} title={item.title}
        meta={`${ownerNames.get(item.center_id) ?? item.commune} · ${specialtyLabel[item.specialty_code]} · ${modalityLabel[item.modality]}`}
        status={<Status value={item.status} />} />,
    )}</div> : <Empty title="No hay solicitudes en esta vista" />}
    <Pagination path={`/portal/solicitudes${search.size ? "?" + search : ""}`} count={result.count ?? 0} index={page} size={size} />
  </>
}

function MatchCard({ match, opportunity }: { match: Match; opportunity: Opportunity }) {
  const eligible = match.verified
  const consent = match.consented_at && !match.revoked_at
  const approved = consent && match.approved_at
  return <article className="rounded-xl border border-line p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <Link href={`/portal/profesionales/${match.professional_id}`} className="text-base font-extrabold text-accent hover:underline">{match.full_name}</Link>
        <p className="mt-1 text-sm text-muted">{match.commune}, {regionLabel[match.region]} · {match.years_experience} años de experiencia</p>
      </div>
      <span className="rounded-full bg-mint px-3 py-1 text-sm font-bold text-accent">{match.score}/100</span>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      <Status value={eligible ? "verified" : "pending"} label={eligible ? "Especialidad verificada" : "Sin verificación vigente"} />
      {match.interested && <Status value="active" label="Manifestó interés" />}
      {match.same_commune && <Status value="active" label="Misma comuna" />}
      {!match.same_commune && match.same_region && <Status value="active" label="Misma región" />}
      {match.introduction_id && <Status value={approved ? "active" : "pending"} label={approved ? "Presentación aprobada" : consent ? "Consentimiento recibido" : match.revoked_at ? "Consentimiento retirado" : "Invitación enviada"} />}
    </div>
    <div className="mt-4 flex flex-wrap gap-3">
      {eligible && !match.introduction_id && <QuickAction intent="staff_invite" data={{ id: opportunity.id, professional: match.professional_id }} submit="Invitar profesional" />}
      {eligible && consent && !approved && match.introduction_id && <QuickAction intent="presentation_approve" data={{ id: match.introduction_id }} submit="Aprobar presentación" />}
      {match.proposal_id && <Button asChild size="sm" variant="outline"><Link href={`/portal/propuestas/${match.proposal_id}`}>Ver propuesta</Link></Button>}
    </div>
    {eligible && approved && match.introduction_id && !match.proposal_id && <details className="mt-4 rounded-lg border border-line px-3 py-2">
      <summary className="cursor-pointer py-1 text-sm font-extrabold text-accent">Redactar propuesta</summary>
      <TermsForm intent="proposal_issue" id={match.introduction_id} kind={opportunity.collaboration_kind} schedule={opportunity.schedule} />
    </details>}
  </article>
}

export async function RequestDetail({ session, id }: { session: PortalSession; id: string }) {
  const { client, staff } = session
  const record = checked(await client.from("opportunities").select("*").eq("id", id).maybeSingle()) as Opportunity | null
  if (!record) notFound()
  const [centerResult, timelineResult, matchResult, memberResult, sharedResult] = await Promise.all([
    client.from("centers").select("*").eq("id", record.center_id).single(),
    client.rpc("opportunity_timeline", { p_id: id }),
    staff && record.status === "open" ? client.rpc("opportunity_matches", { p_opportunity: id }) : null,
    !staff ? client.from("center_members").select("*").eq("center_id", record.center_id).eq("user_id", session.user.id).maybeSingle() : null,
    !staff ? client.rpc("shared_profiles", { p_center: record.center_id }) : null,
  ])
  const center = checked(centerResult) as Center
  const matches = (matchResult ? checked(matchResult) : []) as Match[]
  const member = (memberResult && checked(memberResult)) as Membership | null
  const shared = ((sharedResult ? checked(sharedResult) : []) as SharedProfile[]).filter((item) => item.opportunity_id === id)
  const editor = member?.role === "owner" || member?.role === "editor"
  return <>
    <PageHeader title={record.title} description={center.name} back={["/portal/solicitudes", "Volver a solicitudes"]} actions={<Status value={record.status} />} />
    <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_.8fr]">
      <div className="grid min-w-0 gap-5">
        <Panel title="Detalle de la búsqueda">
          <DetailGrid values={[
            ["Especialidad", specialtyLabel[record.specialty_code]], ["Modalidad", modalityLabel[record.modality]],
            ["Ubicación", `${record.commune}, ${regionLabel[record.region]}`], ["Forma de colaboración", collaborationLabel[record.collaboration_kind]],
            ["Experiencia mínima", `${record.min_experience} años`], ["Horarios", record.schedule.map((block) => blockNames[block]).join(", ") || "A coordinar"],
          ]} />
          <p className="mt-4 whitespace-pre-line border-t border-line pt-4 text-sm leading-6 text-muted">{record.description}</p>
          {record.requirements && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted"><strong>Requisitos adicionales</strong><br />{record.requirements}</p>}
        </Panel>
        {record.status === "draft" && editor && <Panel title="Editar borrador"><OpportunityForm center={center} opportunity={record} /></Panel>}
        {staff && record.status === "open" && <Panel title="Coincidencias">
          <p id="coincidencias" className="mb-4 text-sm leading-6 text-muted">Comparamos especialidad, ubicación, modalidad, disponibilidad, experiencia y preferencias. Revisa los requisitos adicionales antes de invitar.</p>
          {matches.length ? <div className="grid gap-3">{matches.map((match) => <MatchCard key={match.professional_id} match={match} opportunity={record} />)}</div> :
            <p className="text-sm text-muted">No hay perfiles que cumplan los criterios de compatibilidad.</p>}
        </Panel>}
        {!staff && <Panel title="Perfiles autorizados">
          {shared.length ? <ul className="divide-y divide-line">{shared.map((person) => <li key={person.introduction_id} className="py-3">
            <h3 className="text-sm font-extrabold">{person.full_name}</h3>
            <p className="mt-1 text-sm text-muted">{specialtyLabel[person.specialty_code]} · {person.commune}, {regionLabel[person.region]} · {person.years_experience} años de experiencia</p>
          </li>)}</ul> : <p className="text-sm text-muted">Cuando un profesional autorice la presentación y Redvia la apruebe, verás su perfil en esta solicitud.</p>}
        </Panel>}
      </div>
      <div className="grid gap-5">
        {(staff || editor) && record.status !== "closed" && <Panel title="Gestionar solicitud">
          <div className="grid gap-4">
            {editor && record.status === "draft" && <QuickAction intent="opportunity_status" data={{ id, status: "submitted" }} submit="Enviar a revisión" />}
            {staff && ["submitted", "paused", "open"].includes(record.status) &&
              <ActionForm action={portalAction.bind(null, "opportunity_status")} submit={record.status === "open" ? "Guardar visibilidad" : "Abrir oportunidad"}>
                <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value="open" />
                <Field label="Resumen público (opcional)" hint="Incluye solo datos generales. Deja vacío para mostrar la oportunidad únicamente en portales compatibles.">
                  <TextArea name="summary" defaultValue={record.public_summary ?? ""} maxLength={500} />
                </Field>
              </ActionForm>}
            {staff && record.status === "submitted" && <QuickAction intent="opportunity_status" data={{ id, status: "draft" }} submit="Devolver a borrador" />}
            {record.status === "open" && <QuickAction intent="opportunity_status" data={{ id, status: "paused" }} submit="Pausar oportunidad" />}
            <details className="rounded-lg border border-line p-3">
              <summary className="cursor-pointer text-sm font-bold">Cerrar solicitud</summary>
              <p className="my-3 text-xs leading-5 text-muted">El cierre finaliza la búsqueda. Resuelve antes las propuestas en curso.</p>
              <QuickAction intent="opportunity_status" data={{ id, status: "closed" }} submit="Confirmar cierre" />
            </details>
          </div>
        </Panel>}
        <Panel title="Seguimiento"><Timeline events={(checked(timelineResult) ?? []) as TimelineEvent[]} /></Panel>
      </div>
    </div>
  </>
}

export async function ProfessionalOpportunities({ session }: { session: PortalSession }) {
  const { client, user } = session
  const [result, profile] = await Promise.all([
    client.rpc("compatible_opportunities"),
    client.from("professional_profiles").select("discoverable").eq("user_id", user.id).maybeSingle(),
  ])
  const matches = (checked(result) ?? []) as CompatibleOpportunity[]
  const discoverable = checked(profile)?.discoverable
  return <>
    <PageHeader title="Oportunidades compatibles" description="Búsquedas abiertas que coinciden con tu perfil. Si manifiestas interés, Redvia puede considerarte para una invitación." />
    {matches.length ? <div className="grid gap-4 lg:grid-cols-2">
      {matches.map((item) => <Panel key={item.id} title={specialtyLabel[item.specialty_code]}>
        <DetailGrid values={[
          ["Modalidad", modalityLabel[item.modality]], ["Ubicación", `${item.commune}, ${regionLabel[item.region]}`],
          ["Colaboración", collaborationLabel[item.collaboration_kind]], ["Experiencia mínima", `${item.min_experience} años`],
          ["Bloques", item.schedule.map((code) => blockNames[code]).join(", ") || "A coordinar"],
        ]} />
        {item.summary && <p className="mt-4 text-sm leading-6 text-muted">{item.summary}</p>}
        <div className="mt-4 border-t border-line pt-4"><QuickAction intent="interest" data={{ id: item.id, interested: String(!item.interested) }}
          submit={item.interested ? "Retirar mi interés" : "Manifestar interés"} /></div>
      </Panel>)}
    </div> : <Empty title={discoverable === undefined ? "Completa tu perfil para empezar" : discoverable ? "Aún no hay coincidencias" : "Pausaste las coincidencias"}
      action={<Button asChild variant="outline"><Link href="/portal/perfil">Revisar mi perfil <ArrowRight aria-hidden="true" /></Link></Button>}>
      Revisa tus especialidades, modalidades y disponibilidad para encontrar búsquedas compatibles.
    </Empty>}
  </>
}

export async function ProfessionalInvitations({ session }: { session: PortalSession }) {
  const records = (checked(await session.client.rpc("my_introductions")) ?? []) as Introduction[]
  return <>
    <PageHeader title="Invitaciones" description="Revisa a qué centro se enviaría tu perfil, para qué oportunidad y en qué modalidad. Tú decides si autorizas cada presentación." />
    {records.length ? <div className="grid gap-4 lg:grid-cols-2">{records.map((item) => {
      const granted = Boolean(item.consented_at && !item.revoked_at)
      return <Panel title={item.organization} key={item.id}>
        <DetailGrid values={[
          ["Especialidad", specialtyLabel[item.specialty_code]], ["Modalidad", modalityLabel[item.modality]],
          ["Comuna", item.commune], ["Oportunidad", <Status key="opportunity" value={item.status} />],
        ]} />
        <p className="mt-4 text-sm leading-6 text-muted">La presentación comparte nombre, especialidad, comuna, región y años de experiencia con este centro.</p>
        <div className="mt-4 flex flex-wrap items-start gap-3">
          <Status value={granted ? "active" : item.revoked_at ? "revoked" : "pending"} label={granted ? item.approved_at ? "Presentación autorizada" : "Consentimiento entregado" : item.revoked_at ? "Consentimiento retirado" : "Pendiente de tu decisión"} />
          {(granted || item.status === "open") && <QuickAction intent="consent" data={{ id: item.id, allow: String(!granted) }}
            submit={granted ? "Retirar consentimiento" : "Autorizar presentación"} />}
        </div>
      </Panel>
    })}</div> : <Empty title="Aún no tienes invitaciones">Las invitaciones que Redvia decida presentar aparecerán aquí.</Empty>}
  </>
}
