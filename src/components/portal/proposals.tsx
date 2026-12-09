import { AgreementFinance } from "./finance"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Download, FileText } from "lucide-react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { CheckGroup, Field, Input, Select, TextArea } from "@/components/ui/fields"
import {
  shifts, collaboration, collaborationLabel, date, dateOnly, modalityLabel, money, specialtyLabel, statusLabel,
} from "@/lib/catalog"
import { portalAction, uploadAgreementDocument } from "@/lib/portal-actions"
import type { Agreement, AgreementDocument, Proposal, ProposalContext, ProposalMessage, Terms, TimelineEvent } from "@/lib/portal-data"
import { checked, type PortalSession } from "@/lib/portal-session"
import type { Params } from "@/components/portal/profiles"
import { DetailGrid, Empty, PageHeader, Pagination, Panel, QuickAction, RecordLink, Status, Timeline, pageIndex } from "@/components/portal/shared"

const percent = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 })
export function TermsForm({ id, intent, kind, current, schedule }: {
  id: string; intent: "proposal_issue" | "proposal_counter"; kind?: string; current?: Terms; schedule?: string[];
}) {
  return <ActionForm className="mt-4" action={portalAction.bind(null, intent)} submit={intent === "proposal_issue" ? "Enviar propuesta" : "Enviar contrapropuesta"}>
    <input type="hidden" name="id" value={id} />
    {current && <input type="hidden" name="revision" value={current.revision} />}
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Modalidad de colaboración"><Select name="collaboration_kind" choices={collaboration} defaultValue={current?.collaboration_kind ?? kind} required /></Field>
      <Field label="Arancel de consulta (CLP, opcional)"><Input name="fee_clp" type="number" min={0} max={1000000000} defaultValue={current?.fee_clp ?? ""} /></Field>
      <Field label="Tipo de comisión"><Select name="commission_kind" choices={[["none", "Sin comisión"], ["percent", "Porcentaje"], ["fixed", "Monto fijo en CLP"]]} defaultValue={current?.commission_kind ?? "none"} /></Field>
      <Field label="Valor de comisión" hint="Vacío para «Sin comisión»."><Input name="commission_value" type="number" min={0} max={1000000000} step="0.01" defaultValue={current?.commission_value ?? ""} /></Field>
    </div>
    <fieldset className="grid gap-3 sm:grid-cols-3">
      <legend className="mb-2 text-sm font-bold">Participaciones (opcional, total de 100 %)</legend>
      <Field label="Centro (%)"><Input name="center_share" type="number" min={0} max={100} step="0.01" defaultValue={current?.center_share ?? ""} /></Field>
      <Field label="Profesional (%)"><Input name="professional_share" type="number" min={0} max={100} step="0.01" defaultValue={current?.professional_share ?? ""} /></Field>
      <Field label="Redvia (%)"><Input name="redvia_share" type="number" min={0} max={100} step="0.01" defaultValue={current?.redvia_share ?? ""} /></Field>
    </fieldset>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Inicio de vigencia"><Input name="start_date" type="date" defaultValue={current?.start_date} required /></Field>
      <Field label="Fin de vigencia (opcional)"><Input name="end_date" type="date" defaultValue={current?.end_date ?? ""} /></Field>
    </div>
    <CheckGroup name="schedule" legend="Bloques propuestos" choices={shifts} selected={current?.schedule ?? schedule} />
    <Field label="Condiciones de pago"><TextArea name="payment_terms" defaultValue={current?.payment_terms} minLength={5} maxLength={1800} required /></Field>
    <Field label="Condiciones adicionales"><TextArea name="notes" defaultValue={current?.notes} maxLength={1500} /></Field>
  </ActionForm>
}

function TermsSummary({ terms }: { terms: Terms }) {
  const formatPct = (value: number | null) => value === null ? "—" : `${percent.format(value)} %`
  const commission = terms.commission_kind === "none" ? "Sin comisión" : terms.commission_kind === "fixed" ?
    money.format(terms.commission_value ?? 0) : formatPct(terms.commission_value)
  return <>
    <DetailGrid values={[
      ["Bloques pactados", terms.schedule?.map(slot => Object.fromEntries(shifts)[slot]).join(", ") || "A coordinar"],
      ["Forma de colaboración", collaborationLabel[terms.collaboration_kind]],
      ["Arancel de consulta", terms.fee_clp === null ? "Sin arancel registrado" : money.format(terms.fee_clp)],
      ["Comisión", commission],
      ["Reparto (centro / profesional / Redvia)", terms.center_share === null ? "Sin reparto registrado" :
        `${formatPct(terms.center_share)} / ${formatPct(terms.professional_share)} / ${formatPct(terms.redvia_share)}`],
      ["Inicio de vigencia", dateOnly(terms.start_date)], ["Fin de vigencia", terms.end_date ? dateOnly(terms.end_date) : "Sin fecha de término pactada"],
    ]} />
    <div className="mt-4 space-y-3 border-t border-line pt-4 text-sm leading-6 text-muted">
      <div><h3 className="font-extrabold text-ink">Condiciones de pago</h3><p className="whitespace-pre-line">{terms.payment_terms}</p></div>
      {terms.notes && <div><h3 className="font-extrabold text-ink">Condiciones adicionales</h3><p className="whitespace-pre-line">{terms.notes}</p></div>}
    </div>
  </>
}

async function contexts({ client }: PortalSession, ids: string[]) {
  if (!ids.length) return new Map<string, ProposalContext>()
  const rows = (checked(await client.rpc("proposal_contexts", { p_ids: ids })) ?? []) as ProposalContext[]
  return new Map(rows.map((context) => [context.proposal_id, context]))
}

export async function ProposalsPage({ session, params }: { session: PortalSession; params: Params }) {
  const { client, role } = session
  const states = ["sent", "negotiating", "accepted", "rejected", "withdrawn"]
  const filter = typeof params.estado === "string" && states.includes(params.estado) ? params.estado : ""
  const page = pageIndex(params.pagina)
  const size = 20
  let query = client.from("proposals").select("*", { count: "exact" }).order("updated_at", { ascending: false }).range(page * size, (page + 1) * size - 1)
  if (filter) query = query.eq("status", filter)
  const result = await query
  const rows = (checked(result) ?? []) as Proposal[]
  const references = await contexts(session, rows.map((row) => row.id))
  return <>
    <PageHeader title="Propuestas" description="Consulta las condiciones vigentes, las contrapropuestas y el estado de aceptación de ambas partes." />
    <form className="mb-5 flex flex-wrap items-end gap-3" action="/portal/propuestas">
      <Field label="Estado"><Select name="estado" choices={states.map((value) => [value, statusLabel[value]])} defaultValue={filter} placeholder="Todos" /></Field>
      <Button type="submit" variant="outline">Filtrar</Button>
    </form>
    {rows.length ? <div className="surface divide-y divide-line">{rows.map((entry) => {
      const current = references.get(entry.id)
      return <RecordLink key={entry.id} href={`/portal/propuestas/${entry.id}`}
        title={current ? `${specialtyLabel[current.specialty_code]} · ${role === "center" ? current.professional_name ?? "Profesional" : current.center_name}` : "Propuesta comercial"}
        meta={`Versión ${entry.current_revision} · ${date.format(new Date(entry.updated_at))}`}
        status={<Status value={entry.status} />} />
    })}</div> : <Empty title="No hay propuestas en esta vista">Las propuestas enviadas por Redvia quedan disponibles para ambas partes en esta sección.</Empty>}
    <Pagination path={`/portal/propuestas${filter ? "?estado=" + filter : ""}`} count={result.count ?? 0} index={page} size={size} />
  </>
}

export async function ProposalDetail({ session, id }: { session: PortalSession; id: string }) {
  const { client, role, staff } = session
  const proposal = checked(await client.from("proposals").select("*").eq("id", id).maybeSingle()) as Proposal | null
  if (!proposal) notFound()
  const [revisions, contextMap, timeline, linked, thread] = await Promise.all([
    client.from("proposal_revisions").select("*").eq("proposal_id", id).order("revision", { ascending: false }).limit(50),
    contexts(session, [id]),
    client.rpc("proposal_timeline", { p_id: id }),
    client.from("agreements").select("id").eq("proposal_id", id).maybeSingle(),
    client.from("proposal_messages").select("id,author_side,body,created_at").eq("proposal_id", id).order("created_at", { ascending: false }).limit(50),
  ])
  const context = contextMap.get(id)
  const allTerms = (checked(revisions) ?? []) as Terms[]
  const current = allTerms.find((item) => item.revision === proposal.current_revision)
  const active = ["sent", "negotiating"].includes(proposal.status)
  const canAct = active && context?.can_edit
  const alreadyAccepted = role === "center" ? proposal.center_accepted_at : proposal.professional_accepted_at
  const agreement = checked(linked)
  const messages = ((checked(thread) ?? []) as ProposalMessage[]).toReversed()
  const sendMessage = context?.can_edit && context.professional_name && ["sent", "negotiating", "accepted"].includes(proposal.status)
  const senders = { center: "Centro médico", professional: "Profesional", staff: "Redvia Salud" }
  if (!current) throw new Error("No se pudo consultar la versión vigente")

  return <>
    <PageHeader title={context ? `Propuesta de ${specialtyLabel[context.specialty_code]}` : "Propuesta comercial"}
      description={context ? [context.center_name, context.professional_name, modalityLabel[context.modality]].filter(Boolean).join(" · ") : undefined}
      back={["/portal/propuestas", "Volver a propuestas"]} actions={<Status value={proposal.status} />} />
    <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_.8fr]">
      <div className="grid gap-5">
        <Panel title={`Condiciones vigentes · Versión ${current.revision}`}><TermsSummary terms={current} /></Panel>
        {canAct && <Panel title="Negociación">
          <p className="mb-4 text-sm leading-6 text-muted">Una contrapropuesta crea una versión nueva que ambas partes deben revisar y aceptar.</p>
          <details className="rounded-lg border border-line p-3">
            <summary className="cursor-pointer text-sm font-extrabold text-accent">Redactar contrapropuesta</summary>
            <TermsForm intent="proposal_counter" id={id} current={current} />
          </details>
        </Panel>}
        {staff && context?.can_issue && ["rejected", "withdrawn"].includes(proposal.status) && <Panel title="Reenviar propuesta">
          <p className="text-sm text-muted">Se creará una versión nueva y se solicitará otra vez la aceptación de ambas partes.</p>
          <TermsForm intent="proposal_issue" id={proposal.introduction_id} kind={current.collaboration_kind} />
        </Panel>}
        <Panel title="Mensajes de colaboración">
          {messages.length > 0 ? <ol className="divide-y divide-line">
            {messages.map((message) => <li key={message.id} className="py-3">
              <p className="text-sm font-extrabold">{senders[message.author_side]} <time dateTime={message.created_at} className="ml-1 text-xs font-medium text-muted">{date.format(new Date(message.created_at))}</time></p>
              <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-muted">{message.body}</p>
            </li>)}
          </ol> : <p className="text-sm text-muted">Las partes aún no han intercambiado mensajes en este hilo.</p>}
          {sendMessage && <ActionForm className="mt-4 border-t border-line pt-4" action={portalAction.bind(null, "proposal_message")} submit="Enviar mensaje comercial">
            <input type="hidden" name="id" value={id} />
            <Field label="Mensaje comercial" hint="Comparte solo información relacionada con la colaboración. Evita incluir datos de pacientes.">
              <TextArea name="body" minLength={2} maxLength={2000} required />
            </Field>
          </ActionForm>}
        </Panel>
        {allTerms.length > 1 && <Panel title="Historial de versiones">
          <div className="grid gap-2">
            {allTerms.filter((item) => item.revision !== current.revision).map((item) => <details className="rounded-lg border border-line p-3" key={item.revision}>
              <summary className="cursor-pointer text-sm font-bold">Versión {item.revision} · {date.format(new Date(item.offered_at))}</summary>
              <div className="mt-3"><TermsSummary terms={item} /></div>
            </details>)}
          </div>
        </Panel>}
      </div>
      <div className="grid min-w-0 gap-5">
        <Panel title="Decisiones">
          <DetailGrid values={[
            ["Centro médico", <Status key="center" value={proposal.center_accepted_at ? "accepted" : "pending"} />],
            ["Profesional", <Status key="professional" value={proposal.professional_accepted_at ? "accepted" : "pending"} />],
          ]} />
          {canAct && <div className="mt-4 grid gap-3 border-t border-line pt-4">
            {!staff && !alreadyAccepted && <QuickAction intent="proposal_response" data={{ id, revision: String(current.revision), response: "accept" }} submit={`Aceptar versión ${current.revision}`} />}
            <details className="rounded-lg border border-line p-3">
              <summary className="cursor-pointer text-sm font-bold">{staff ? "Retirar propuesta" : "Rechazar propuesta"}</summary>
              <div className="mt-3"><QuickAction intent="proposal_response" data={{ id, revision: String(current.revision), response: staff ? "withdraw" : "reject" }} submit={staff ? "Confirmar retiro" : "Confirmar rechazo"} /></div>
            </details>
          </div>}
          {agreement && <Button asChild className="mt-4" variant="outline"><Link href={`/portal/acuerdos/${agreement.id}`}>Ver acuerdo asociado</Link></Button>}
        </Panel>
        <Panel title="Seguimiento"><Timeline events={(checked(timeline) ?? []) as TimelineEvent[]} /></Panel>
      </div>
    </div>
  </>
}

export async function AgreementsPage({ session, params }: { session: PortalSession; params: Params }) {
  const page = pageIndex(params.pagina)
  const size = 20
  const result = await session.client.from("agreements").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(page * size, (page + 1) * size - 1)
  const agreements = (checked(result) ?? []) as Agreement[]
  const venue = await contexts(session, agreements.map((item) => item.proposal_id))
  return <>
    <PageHeader title="Acuerdos" description="Consulta las colaboraciones, las condiciones que aceptaron ambas partes y los documentos que formalizan cada acuerdo." />
    {agreements.length ? <div className="surface divide-y divide-line">{agreements.map((item) => {
      const context = venue.get(item.proposal_id)
      return <RecordLink key={item.id} href={`/portal/acuerdos/${item.id}`} title={context ? `${context.center_name} · ${specialtyLabel[context.specialty_code]}` : "Acuerdo de colaboración"}
        meta={`Registrado el ${date.format(new Date(item.created_at))}`} status={<Status value={item.status} />} />
    })}</div> : <Empty title="Aún no hay acuerdos registrados">Los acuerdos aparecen cuando ambas partes aceptan la misma versión de una propuesta.</Empty>}
    <Pagination path="/portal/acuerdos" count={result.count ?? 0} index={page} size={size} />
  </>
}

export async function AgreementDetail({ session, id }: { session: PortalSession; id: string }) {
  const { client, staff } = session
  const agreement = checked(await client.from("agreements").select("*").eq("id", id).maybeSingle()) as Agreement | null
  if (!agreement) notFound()
  const [revision, docs, contextMap] = await Promise.all([
    client.from("proposal_revisions").select("*").eq("proposal_id", agreement.proposal_id).eq("revision", agreement.revision).single(),
    client.from("agreement_documents").select("id,agreement_id,name,created_at").eq("agreement_id", id).order("created_at", { ascending: false }).limit(50),
    contexts(session, [agreement.proposal_id]),
  ])
  const context = contextMap.get(agreement.proposal_id)
  const terms = checked(revision) as Terms
  const documents = (checked(docs) ?? []) as AgreementDocument[]
  return <>
    <PageHeader title="Acuerdo de colaboración" description={context ? `${context.center_name} · ${specialtyLabel[context.specialty_code]}` : undefined}
      back={["/portal/acuerdos", "Volver a acuerdos"]} actions={<Status value={agreement.status} />} />
    <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_.8fr]">
      <Panel title={`Condiciones acordadas · Versión ${terms.revision}`}>
        <TermsSummary terms={terms} />
        <Button className="mt-4" variant="outline" asChild><Link href={`/portal/propuestas/${agreement.proposal_id}`}>Consultar propuesta</Link></Button>
      </Panel>
      <div className="grid gap-5">
        <Panel title="Documentos del acuerdo">
          {documents.length ? <ul className="divide-y divide-line">{documents.map((doc) =>
            <li className="py-2" key={doc.id}><a href={`/portal/documentos/${doc.id}`} className="flex items-center gap-2 text-sm font-bold text-accent hover:underline">
              <Download size={17} className="shrink-0" aria-hidden="true" /><span className="min-w-0 break-all">{doc.name}</span>
            </a></li>,
          )}</ul> : <p className="flex items-center gap-2 text-sm text-muted"><FileText size={17} aria-hidden="true" /> Todavía no hay documentos vinculados.</p>}
          {staff && <ActionForm className="mt-4 border-t border-line pt-4" action={uploadAgreementDocument} submit="Vincular documento">
            <input type="hidden" name="id" value={id} />
            <Field label="Documento firmado" hint="PDF de hasta 3,5 MiB."><Input name="document" type="file" accept="application/pdf,.pdf" required /></Field>
          </ActionForm>}
        </Panel>
        {staff && ["pending_signature", "active"].includes(agreement.status) && <Panel title="Gestionar acuerdo">
          <div className="grid gap-3">
            {agreement.status === "pending_signature" && documents.length > 0 && <QuickAction intent="agreement_transition" data={{ id, status: "active" }} submit="Activar acuerdo" />}
            {agreement.status === "active" && <QuickAction intent="agreement_transition" data={{ id, status: "ended" }} submit="Finalizar acuerdo" />}
            <details className="rounded-lg border border-line p-3">
              <summary className="cursor-pointer text-sm font-bold">Cancelar acuerdo</summary>
              <div className="mt-3"><QuickAction intent="agreement_transition" data={{ id, status: "canceled" }} submit="Confirmar cancelación" /></div>
            </details>
          </div>
        </Panel>}
      </div>
    </div>
    {agreement.activated_at && session.role !== "commercial" && <AgreementFinance session={session} agreement={agreement} terms={terms} editable={Boolean(context?.can_edit)} />}
  </>
}
