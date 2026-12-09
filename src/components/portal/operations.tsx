import Link from "next/link"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { Field, Input, Select } from "@/components/ui/fields"
import { dateOnly, shifts, specialtyLabel, statusLabel } from "@/lib/catalog"
import { portalAction } from "@/lib/portal-actions"
import { checked, type PortalSession } from "@/lib/portal-session"
import { Empty, Panel, PageHeader, Pagination, QuickAction, RecordLink, pageIndex } from "./shared"
import type { Params } from "./profiles"

export async function WeeklyAvailability({session}:{session:PortalSession}) {
  const pro = checked(await session.client.from("professional_profiles").select("availability").eq("user_id",session.user.id).maybeSingle())
  return <><PageHeader title="Disponibilidad semanal" description="Selecciona las mañanas y tardes que podrías dedicar a colaboraciones online. Redvia utiliza estos bloques para revisar oportunidades." />
    {pro ? <Panel title="Mis bloques disponibles" className="max-w-xl"><ActionForm action={portalAction.bind(null,"weekly_availability")} submit="Guardar disponibilidad">
      <fieldset><legend className="mb-3 text-sm text-muted">Horario de referencia de Chile continental</legend>
        {shifts.filter((_,i)=>i%2===0).map(([code,day],index)=><div key={code} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 border-b border-line py-2">
          <span className="text-sm font-bold">{day.split(" ")[0]}</span>{shifts.slice(index*2,index*2+2).map(([key,label])=><label key={key} className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm has-checked:bg-mint">
            <input type="checkbox" name="availability" value={key} aria-label={label} defaultChecked={pro.availability.includes(key)} className="accent-accent" />{label.slice(-2)}</label>)}</div>)}
      </fieldset></ActionForm></Panel> : <Empty title="Completa primero tu perfil" action={<Link className="font-bold text-accent underline" href="/portal/perfil">Crear perfil profesional</Link>} />}
  </>
}
export async function OnlineAgenda({session}:{session:PortalSession}) {
  const records = (checked(await session.client.rpc("agreed_online_blocks")) ?? []) as {agreement_id:string;center_name:string;specialty_code:string;schedule:string[]|null;start_date:string;end_date:string|null}[]
  const days = Object.fromEntries(shifts)
  return <><PageHeader title="Bloques de telemedicina" description="Horarios semanales recogidos en la versión aceptada de tus acuerdos activos." />
    {records.length ? <div className="surface divide-y divide-line">{records.map(r=><RecordLink key={r.agreement_id} href={"/portal/acuerdos/"+r.agreement_id}
      title={r.center_name+" · "+specialtyLabel[r.specialty_code]} meta={(r.schedule?.map(s=>days[s]).join(", ") || "Horario por coordinar") + " · Desde " + dateOnly(r.start_date)} />)}</div> :
      <Empty title="Todavía no hay bloques acordados">Los horarios aparecerán al activar un acuerdo de telemedicina.</Empty>}</>
}
export async function Connections({session,params}:{session:PortalSession;params:Params}) {
  const page=pageIndex(params.pagina), size=20
  const result = await session.client.from("opportunities").select("id,title,specialty_code,modality",{count:"exact"}).eq("status","open").order("updated_at",{ascending:false}).range(page*size,(page+1)*size-1)
  const rows = checked(result) ?? []
  return <><PageHeader title="Conexiones y coincidencias" description="Abre una búsqueda para revisar compatibilidad, invitar a especialistas y autorizar presentaciones." />
    {rows.length ? <div className="surface divide-y divide-line">{rows.map(r=><RecordLink key={r.id} href={"/portal/solicitudes/"+r.id+"#coincidencias"} title={r.title} meta={specialtyLabel[r.specialty_code]+" · "+r.modality} />)}</div> : <Empty title="Todavía no hay búsquedas abiertas" />}
    <Pagination path="/portal/conexiones" index={page} count={result.count ?? 0} size={size} /></>
}
export async function TeamInvitation({session}:{session:PortalSession}) {
  const rows = (checked(await session.client.rpc("my_staff_invitation")) ?? []) as {id:string;access_role:string}[]
  if (!rows.length) return null
  return <Panel title="Invitación al equipo de Redvia" className="mb-5"><p className="mb-3 text-sm">Para aceptar el acceso como {statusLabel[rows[0].access_role]}, verifica tu segundo factor.</p>
    <Link href="/seguridad" className="mb-3 inline-block font-bold text-accent underline">Configurar o verificar autenticador</Link>
    <QuickAction intent="team_accept" data={{id:rows[0].id}} submit="Aceptar acceso al equipo" /></Panel>
}
const teamRoles = [["commercial","Personal comercial"],["admin","Administrador"]] as const
export async function StaffSettings({session}:{session:PortalSession}) {
  const [roster, pending] = session.admin ? await Promise.all([session.client.rpc("list_staff"),session.client.from("business_invitations").select("id,email,access_role,expires_at,sent_at,attempts").eq("purpose","team").is("revoked_at",null).is("accepted_at",null).gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(100)]) : [null,null]
  const staff = (roster ? checked(roster) : []) as {id:string;display_name:string;role:string}[]
  return <><PageHeader title="Configuración" description="Accesos del equipo y herramientas de administración de Redvia." />
    <div className="grid items-start gap-5 lg:grid-cols-2"><Panel title="Herramientas"><div className="grid gap-2">
      {[["preferencias","Mi cuenta y seguridad"],["estadisticas","Estadísticas"],["contactos","Bandeja de contacto general"],...(session.admin ? [["auditoria","Auditoría"],["contenido","Contenido web"]] : [])].map(([path,label])=><Link className="text-sm font-bold text-accent underline" key={path} href={"/portal/"+path}>{label}</Link>)}</div></Panel>
    {session.admin && <><Panel title="Invitar al equipo"><ActionForm action={portalAction.bind(null,"team_invite")} submit="Invitar trabajador">
      <Field label="Correo de trabajo"><Input name="email" type="email" required /></Field><Field label="Permiso inicial"><Select name="role" choices={teamRoles} required /></Field>
    </ActionForm></Panel><Panel title="Trabajadores con acceso">{staff.map(person=><article key={person.id} className="mb-3 border-b border-line pb-3"><strong>{person.display_name}</strong> · {statusLabel[person.role]}
      {person.id !== session.user.id && <details className="mt-2"><summary className="cursor-pointer text-sm font-bold text-accent">Gestionar acceso</summary>
        <ActionForm className="mt-2" action={portalAction.bind(null,"team_manage")} submit="Aplicar cambio de acceso" compact><input name="id" type="hidden" value={person.id} />
          <Field label="Permiso del trabajador"><Select name="role" choices={[...teamRoles,["remove","Revocar acceso interno"]]} defaultValue={person.role} required /></Field></ActionForm></details>}</article>)}</Panel>
    <Panel title="Invitaciones al equipo pendientes">{pending && (checked(pending) ?? []).map(i=><article key={i.id} className="mb-3"><p className="mb-2 break-all text-sm">{i.email} · {statusLabel[i.access_role]} · {i.sent_at ? "Enviada" : i.attempts >= 6 ? "Requiere reenvío" : "En cola"} · hasta {dateOnly(i.expires_at.slice(0,10))}</p><QuickAction intent="business_revoke" data={{id:i.id}} submit="Revocar invitación" /></article>)}
      {!pending?.data?.length && <p className="text-sm text-muted">No hay invitaciones pendientes.</p>}</Panel></>}</div></>
}
export async function PendingWork({session}:{session:PortalSession}) {
  const {client,staff,role} = session
  const isCenter=role==="center"
  const awaiting = client.from("proposals").select("id",{count:"exact",head:true}).in("status",["sent","negotiating"])
  const queries = staff ? [
    ["Prospectos nuevos","/portal/crm?estado=new&vinculo=prospect",client.from("crm_records").select("id",{count:"exact",head:true}).not("prospect_type","is",null).eq("stage","new")],
    ["Solicitudes por revisar","/portal/solicitudes?estado=submitted",client.from("opportunities").select("id",{count:"exact",head:true}).eq("status","submitted")],
    ["Especialidades por verificar","/portal/profesionales?verificacion=pending",client.from("verifications").select("professional_id",{count:"exact",head:true}).eq("status","pending")],
    ["Propuestas en negociación","/portal/propuestas?estado=negotiating",client.from("proposals").select("id",{count:"exact",head:true}).eq("status","negotiating")],
  ] as const : isCenter ? [
    ["Borradores por enviar","/portal/solicitudes?estado=draft",client.from("opportunities").select("id",{count:"exact",head:true}).eq("status","draft")],
    ["Propuestas por responder","/portal/propuestas",awaiting.is("center_accepted_at",null)],
  ] as const : [
    ["Invitaciones por revisar","/portal/invitaciones",client.from("introductions").select("id",{count:"exact",head:true}).is("consented_at",null).is("revoked_at",null)],
    ["Propuestas por responder","/portal/propuestas",awaiting.is("professional_accepted_at",null)],
  ] as const
  const tasks=await Promise.all(queries.map(async ([name,href,query])=>{const result=await query;checked<unknown>(result);return {name,href,count:result.count ?? 0}}))
  return <Panel title="Pendientes de atención" className="mb-5"><div className="grid gap-2 sm:grid-cols-2">{tasks.map(t=><Button asChild key={t.href} variant="outline" className="h-auto justify-between whitespace-normal text-left"><Link href={t.href}>{t.name}<strong>{t.count}</strong></Link></Button>)}</div></Panel>
}

