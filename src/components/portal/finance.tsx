import Link from "next/link"
import { notFound } from "next/navigation"
import { BillingFields } from "./billing-fields"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { Field, Input, Select } from "@/components/ui/fields"
import { dateOnly, money } from "@/lib/catalog"
import { idSchema } from "@/lib/forms"
import { portalAction } from "@/lib/portal-actions"
import type { Agreement, Terms } from "@/lib/portal-data"
import { checked, type PortalSession } from "@/lib/portal-session"
import { DetailGrid, Empty, PageHeader, Pagination, Panel, QuickAction, RecordLink, Status, pageIndex } from "./shared"
import type { Params } from "./profiles"

const labels: Record<string,string> = { review:"En revisión", receivable:"Pendiente de cobro", paid:"Cobrado" }
const parties = { center:"Centro médico", professional:"Especialista", redvia:"Redvia Salud" }
const models: Record<string,string> = { shares:"Reparto del total",percent:"Comisión porcentual",fixed_month:"Comisión fija mensual",fixed_visit:"Comisión fija por consulta",none:"Sin comisión" }
type Month = {id:string; agreement_id:string; period:string; center_name:string; professional_name:string; visits:number; fee_clp:number; gross:number; center_clp:number; professional_clp:number; redvia_clp:number; paid_clp:number; state:string; version:number; center_id:string; professional_id:string|null}
const first = (value: Params[string]) => typeof value === "string" ? value : ""
function MonthLinks({records}:{records:Month[]}) {
  return <div className="surface divide-y divide-line">{records.map(r => <RecordLink key={r.id} href={"/portal/finanzas/" + r.id}
    title={r.period.slice(0,7) + " · " + r.center_name} meta={r.professional_name + " · " + r.visits + " consultas · " + money.format(r.gross)}
    status={<Status value={r.state} label={labels[r.state]} />} />)}</div>
}
function VolumeForm({agreement,record}:{agreement:string;record?:Month}) {
  return <ActionForm action={portalAction.bind(null,"volume")} submit={record ? "Actualizar volumen" : "Crear liquidación en revisión"}>
    <input type="hidden" name="id" value={agreement} /><input type="hidden" name="version" value={record?.version ?? 0} />
    <Field label="Mes liquidado"><Input name="month" type="month" defaultValue={record?.period.slice(0,7)} readOnly={Boolean(record)} required /></Field>
    <Field label="Total mensual de consultas" hint="Solo el número agregado de consultas realizadas."><Input name="visits" type="number" min={0} max={1000000} defaultValue={record?.visits} required /></Field>
  </ActionForm>
}
export async function AgreementFinance({session,agreement,terms,editable}:{session:PortalSession;agreement:Agreement;terms:Terms;editable:boolean}) {
  const [rules, months] = await Promise.all([
    session.client.from("billing_terms").select("*").eq("agreement_id",agreement.id).order("effective_month",{ascending:false}).limit(36),
    session.client.rpc("finance_report").eq("agreement_id", agreement.id).limit(36),
  ])
  const conditions = checked(rules) ?? []
  const records = (checked(months) ?? []) as Month[]
  return <div className="mt-5 grid items-start gap-5 lg:grid-cols-2"><Panel title="Condiciones de liquidación">
    {conditions.length ? conditions.map(t => <article key={t.id} className="mb-3 border-b border-line pb-3 text-sm"><strong>Desde {t.effective_month.slice(0,7)} · {money.format(t.fee_clp)} por consulta</strong>
      <p>{models[t.model]}{t.model === "percent" ? " · " + t.commission + " %" : t.model.startsWith("fixed") ? " · " + money.format(t.commission) : ""}</p>
      <p>Centro {t.center_pct} % {t.model === "shares" ? "del total · Especialista " + t.professional_pct + " % del total" : "del saldo después de comisión"}</p><p>{t.basis}</p></article>) :
      <p className="text-sm text-muted">Administración debe indicar el arancel y el reparto pactados para empezar a liquidar.</p>}
    {session.admin && <details className="mt-4"><summary className="cursor-pointer font-bold text-accent">Configurar condiciones económicas</summary>
      <ActionForm className="mt-4" action={portalAction.bind(null,"billing_terms")} submit="Guardar condiciones de liquidación"><input name="id" type="hidden" value={agreement.id} /><BillingFields fee={terms.fee_clp} /></ActionForm></details>}
    </Panel><Panel title="Liquidaciones del acuerdo">
      {records.length ? <MonthLinks records={records} /> : <p className="text-sm text-muted">Todavía no hay liquidaciones registradas.</p>}
      {conditions.length > 0 && (session.admin || (session.role === "center" && editable)) && <details className="mt-4"><summary className="cursor-pointer font-bold text-accent">Registrar actividad mensual</summary><div className="mt-4"><VolumeForm agreement={agreement.id} /></div></details>}
    </Panel></div>
}

export async function FinancePage({session,params}:{session:PortalSession;params:Params}) {
  const month = first(params.mes), center = first(params.centro), professional = first(params.profesional)
  if ((month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) || [center,professional].some(id => id && !idSchema.safeParse(id).success)) notFound()
  const page = pageIndex(params.pagina), size=24
  const result = await session.client.rpc("finance_report", {p_month: month ? month + "-01" : null,p_center:center || null,p_professional:professional || null},{count:"exact"}).range(page*size,(page+1)*size-1)
  const records = (checked(result) ?? []) as Month[]
  const query = new URLSearchParams(Object.entries({mes:month,centro:center,profesional:professional}).filter(([,v])=>v))
  const url = (base:string) => base + (query.size ? "?" + query : "")
  return <><PageHeader title="Finanzas" description="Revisa las liquidaciones mensuales y los pagos entre las partes de cada acuerdo."
    actions={session.admin && <Button asChild variant="outline"><a href={url("/portal/exportaciones/finanzas")}>Exportar reporte</a></Button>} />
    <form className="mb-4 flex flex-wrap items-end gap-3"><Field label="Mes del reporte"><Input name="mes" type="month" defaultValue={month} /></Field>
      {center && <input type="hidden" name="centro" value={center} />}{professional && <input type="hidden" name="profesional" value={professional} />}
      <Button variant="outline">Filtrar</Button>{query.size > 0 && <Link className="font-bold text-accent underline" href="/portal/finanzas">Quitar filtros</Link>}</form>
    {records.length ? <MonthLinks records={records} /> : <Empty title="Sin liquidaciones para esta selección" action={<Link className="font-bold text-accent underline" href="/portal/acuerdos">Ver acuerdos</Link>}>Cada liquidación se inicia desde el acuerdo correspondiente.</Empty>}
    <Pagination path={url("/portal/finanzas")} count={result.count ?? 0} index={page} size={size} /></>
}

export async function FinanceDetail({session,id}:{session:PortalSession;id:string}) {
  const r = checked(await session.client.rpc("finance_report").eq("id",id).maybeSingle()) as Month | null
  if (!r) notFound()
  const [pay,member] = await Promise.all([
    session.client.from("finance_payments").select("id,beneficiary,amount,reference,paid_on").eq("settlement_id",id).order("paid_on",{ascending:false}),
    session.role === "center" ? session.client.from("center_members").select("role").eq("center_id",r.center_id).eq("user_id",session.user.id).maybeSingle() : null,
  ])
  const payments = checked(pay) ?? []
  const editor = session.admin || Boolean(member && ["owner","editor"].includes(checked(member)?.role))
  const outstanding = Object.entries(parties).filter(([key]) => Number(r[(key+"_clp") as keyof Month]) > payments.filter(p=>p.beneficiary===key).reduce((t,p)=>t+Number(p.amount),0))
  return <><PageHeader title={"Liquidación · " + r.period.slice(0,7)} description={r.center_name + " · " + r.professional_name} back={["/portal/finanzas","Volver a finanzas"]} actions={<Status value={r.state} label={labels[r.state]} />} />
    <div className="grid items-start gap-5 lg:grid-cols-2"><Panel title="Distribución del mes">
      <DetailGrid values={[["Consultas agregadas",r.visits],["Arancel",money.format(r.fee_clp)],["Total",money.format(r.gross)],["Centro",money.format(r.center_clp)],["Especialista",money.format(r.professional_clp)],["Redvia",money.format(r.redvia_clp)],["Cobrado",money.format(r.paid_clp)],["Saldo",money.format(r.gross-r.paid_clp)]]} />
      <div className="mt-4 grid gap-2 text-sm font-bold text-accent underline"><Link href={"/portal/acuerdos/"+r.agreement_id}>Ver acuerdo</Link><Link href={"/portal/finanzas?centro="+r.center_id}>Reporte del centro</Link>{r.professional_id && <Link href={"/portal/finanzas?profesional="+r.professional_id}>Reporte del especialista</Link>}</div>
    </Panel><Panel title="Historial de pagos">{payments.length ? payments.map(p=><p className="mb-2 break-words text-sm" key={p.id}>{dateOnly(p.paid_on)} · {parties[p.beneficiary as keyof typeof parties]} · {money.format(p.amount)} · {p.reference}</p>):<p className="text-sm text-muted">Aún no se han registrado pagos.</p>}
      {session.admin && r.state==="receivable" && <ActionForm className="mt-4" action={portalAction.bind(null,"payment")} submit="Registrar pago">
        <input type="hidden" name="id" value={id} /><Field label="Beneficiario"><Select name="party" choices={outstanding} required /></Field>
        <Field label="Monto recibido en CLP"><Input name="amount" type="number" min={1} required /></Field><Field label="Fecha de pago"><Input name="date" type="date" required /></Field>
        <Field label="Referencia del pago"><Input name="reference" minLength={2} maxLength={100} required /></Field></ActionForm>}</Panel>
      {r.state==="review" && editor && <Panel title="Volumen en revisión"><VolumeForm agreement={r.agreement_id} record={r} />
        {session.admin && <div className="mt-5 border-t border-line pt-4"><QuickAction intent="approve_month" data={{id,version:String(r.version)}} submit="Aprobar liquidación" /></div>}</Panel>}</div></>
}

