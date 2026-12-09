import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, Plus } from "lucide-react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { CheckGroup, Field, Input, Select, TextArea } from "@/components/ui/fields"
import { changePassword } from "@/lib/auth-actions"
import {
  collaboration, collaborationLabel, date, modalities, modalityLabel, regionLabel, regions,
  registryUrl, shifts, specialties, specialtyLabel, statusLabel,
} from "@/lib/catalog"
import { portalAction } from "@/lib/portal-actions"
import type { Center, CenterWithAccess, Membership, Professional, Verification } from "@/lib/portal-data"
import { checked, type PortalSession } from "@/lib/portal-session"
import { DetailGrid, Empty, PageHeader, Panel, QuickAction, Status } from "@/components/portal/shared"
import { idSchema } from "@/lib/forms"

export const specialtyChoices = specialties.map(([value, name]) => [value, name] as const)
export type Params = Record<string, string | string[] | undefined>

export async function myCenters({ client, user }: PortalSession) {
  const [centerResult, membershipResult] = await Promise.all([
    client.from("centers").select("*").order("name").limit(100),
    client.from("center_members").select("*").eq("user_id", user.id).limit(100),
  ])
  const centers = (checked(centerResult) ?? []) as Center[]
  const roles = new Map(((checked(membershipResult) ?? []) as Membership[]).map((member) => [member.center_id, member.role]))
  return centers.flatMap((center): CenterWithAccess[] => {
    const access = roles.get(center.id)
    return access ? [{ ...center, access }] : []
  })
}

export function selectCenter(centers: CenterWithAccess[], value: Params[string]) {
  if (value === undefined || value === "") return centers[0]
  const center = centers.find((record) => record.id === value)
  if (!center) notFound()
  return center
}

export function CenterSelector({ centers, active, path, extra }: { centers: CenterWithAccess[]; active?: string; path: string; extra?: [string, string] }) {
  if (centers.length < 2) return null
  return <form action={path} className="mb-5 flex flex-wrap items-end gap-3">
    {extra && <input type="hidden" name={extra[0]} value={extra[1]} />}
    <Field label="Centro médico"><Select name="centro" choices={centers.map((center) => [center.id, center.name])} defaultValue={active} /></Field>
    <Button type="submit" variant="outline">Seleccionar</Button>
  </form>
}

function PlaceFields({ region, commune }: { region?: string; commune?: string }) {
  return <div className="grid gap-4 sm:grid-cols-2">
    <Field label="Región"><Select choices={regions} name="region" defaultValue={region ?? "VS"} required /></Field>
    <Field label="Comuna"><Input name="commune" defaultValue={commune} placeholder="Ej. Viña del Mar" minLength={2} maxLength={100} required /></Field>
  </div>
}

export async function ProfessionalProfile({ session }: { session: PortalSession }) {
  const { client, user, profile } = session
  const [personal, selected, verification] = await Promise.all([
    client.from("professional_profiles").select("*").eq("user_id", user.id).maybeSingle(),
    client.from("professional_specialties").select("specialty_code").eq("professional_id", user.id).eq("active", true),
    client.from("verifications").select("*").eq("professional_id", user.id),
  ])
  const current = checked(personal) as Professional | null
  const selection = ((checked(selected) ?? []) as { specialty_code: string }[]).map((item) => item.specialty_code)
  const requests = new Map(((checked(verification) ?? []) as Verification[]).map((item) => [item.specialty_code, item]))
  return <>
    <PageHeader title="Perfil profesional" description="Mantén actualizadas las especialidades, modalidades y disponibilidad que Redvia utiliza para revisar coincidencias." />
    <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_.9fr]">
      <Panel title="Datos profesionales">
        <ActionForm action={portalAction.bind(null, "professional_save")} submit="Guardar perfil">
          {current && <input type="hidden" name="existing" value="true" />}
          <div className="grid gap-4 sm:grid-cols-[1fr_.55fr]">
            <Field label="Nombre completo"><Input name="full_name" autoComplete="name" defaultValue={current?.full_name ?? profile.display_name} minLength={3} maxLength={120} required /></Field>
            <Field label="Años de experiencia"><Input name="years" type="number" defaultValue={current?.years_experience ?? 0} min={0} max={80} required /></Field>
          </div>
          <PlaceFields region={current?.region} commune={current?.commune} />
          <CheckGroup name="modalities" legend="Modalidades de atención" choices={modalities} selected={current?.modalities ?? ["telemedicina"]} />
          <CheckGroup name="specialties" legend="Especialidades (hasta 12)" choices={specialtyChoices} selected={selection} />
          {current ? <Link href="/portal/disponibilidad" className="text-sm font-bold text-accent underline">Editar disponibilidad semanal</Link> : <details><summary className="cursor-pointer text-sm font-bold">Disponibilidad semanal inicial (opcional)</summary><CheckGroup name="availability" legend="Bloques disponibles" choices={shifts} /></details>}
          <CheckGroup name="preferences" legend="Preferencias de colaboración" choices={collaboration} selected={current?.preferences} />
          <Field label="Experiencia y presentación" hint="Este texto queda visible para tu cuenta y el equipo autorizado de Redvia.">
            <TextArea name="bio" defaultValue={current?.bio} maxLength={1800} />
          </Field>
          <label className="flex items-start gap-2 text-sm text-muted">
            <input name="discoverable" type="checkbox" className="mt-1 size-4 accent-accent" defaultChecked={current?.discoverable ?? true} />
            <span>Participar en nuevas coincidencias. Administra el consentimiento de cada centro desde <Link href="/portal/invitaciones" className="font-bold text-accent underline">Invitaciones</Link>.</span>
          </label>
        </ActionForm>
      </Panel>
      <Panel title="Verificación de especialidades">
        <p className="mb-4 text-sm leading-6 text-muted">Redvia comprueba tu habilitación y especialidad en el <Link href={registryUrl} target="_blank" rel="noreferrer" className="font-bold text-accent underline">registro oficial</Link>.</p>
        {selection.length === 0 && <p className="text-sm text-muted">Guarda al menos una especialidad para solicitar su revisión.</p>}
        <div className="grid gap-4">
          {selection.map((code) => {
            const review = requests.get(code)
            return <article className="rounded-xl border border-line p-4" key={code}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-sm font-extrabold">{specialtyLabel[code]}</h3>
                <Status value={review?.status ?? "draft"} label={review ? undefined : "Sin solicitud"} />
              </div>
              {review?.checked_at && <p className="mt-2 text-xs text-muted">Revisión: {date.format(new Date(review.checked_at))}</p>}
              {review?.review_note && <p className="mt-2 text-sm text-muted">{review.review_note}</p>}
              <ActionForm className="mt-3" action={portalAction.bind(null, "verification_request")} submit={review ? "Actualizar solicitud" : "Solicitar verificación"} compact>
                <input type="hidden" name="specialty" value={code} />
                <Field label="Número de inscripción" hint={review?.status === "verified" ? "Cambiar el número activará una nueva revisión." : undefined}>
                  <Input name="registry" inputMode="numeric" pattern="[0-9]{1,24}" defaultValue={review?.registry_number} required />
                </Field>
              </ActionForm>
            </article>
          })}
        </div>
      </Panel>
    </div>
  </>
}

export async function CenterProfile({ session, params }: { session: PortalSession; params: Params }) {
  const centers = await myCenters(session)
  const create = params.nuevo === "1"
  const center = create ? undefined : selectCenter(centers, params.centro)
  const canEdit = !center || center.access !== "viewer"
  const fields = center && await session.client.from("center_specialties").select("specialty_code").eq("center_id", center.id)
  const selected = fields ? ((checked(fields) ?? []) as { specialty_code: string }[]).map((entry) => entry.specialty_code) : []
  return <>
    <PageHeader title="Perfil institucional" description="Administra los datos que identifican a tu centro y su oferta de atención." actions={
      center && <Button asChild variant="outline"><Link href="/portal/perfil?nuevo=1"><Plus aria-hidden="true" /> Registrar otro centro</Link></Button>
    } />
    <CenterSelector centers={centers} active={center?.id} path="/portal/perfil" />
    {create && centers.length > 0 && <Link className="mb-4 block text-sm font-bold text-accent underline" href="/portal/perfil">Volver a mis centros</Link>}
    {canEdit ? <Panel title={center?.name ?? "Registrar centro médico"} className="max-w-3xl">
      <ActionForm key={center?.id ?? "new"} action={portalAction.bind(null, "center_save")} submit={center ? "Guardar perfil institucional" : "Registrar centro"}>
        <input type="hidden" name="id" value={center?.id ?? ""} />
        <Field label="Nombre institucional"><Input name="name" autoComplete="organization" defaultValue={center?.name} minLength={3} maxLength={140} required /></Field>
        <PlaceFields region={center?.region} commune={center?.commune} />
        <Field label="Correo de contacto institucional"><Input name="email" type="email" defaultValue={center?.business_email ?? session.user.email} maxLength={254} required /></Field>
        <CheckGroup name="modalities" legend="Modalidades de atención" choices={modalities} selected={center?.modalities} />
        <CheckGroup name="specialties" legend="Especialidades del centro" choices={specialtyChoices} selected={selected} />
        <Field label="Descripción institucional"><TextArea name="description" defaultValue={center?.description} maxLength={1600} /></Field>
      </ActionForm>
    </Panel> : center && <Panel title={center.name}>
      <DetailGrid values={[
        ["Ubicación", `${center.commune}, ${regionLabel[center.region]}`], ["Correo institucional", center.business_email],
        ["Modalidades", center.modalities.map((mode) => modalityLabel[mode]).join(", ")],
        ["Especialidades", selected.map((code) => specialtyLabel[code]).join(", ") || "Sin especialidades registradas"],
        ["Mi permiso", statusLabel[center.access]],
      ]} />
      {center.description && <p className="mt-4 whitespace-pre-line text-sm text-muted">{center.description}</p>}
    </Panel>}
  </>
}

type Invitation = { id: string; center_name: string; access_role: string; expires_at: string }
type SentInvitation = { id: string; email: string; access_role: string; expires_at: string; accepted_at: string | null; revoked_at: string | null }
type Roster = { user_id: string; display_name: string; role: string }

export async function CenterTeam({ session, params }: { session: PortalSession; params: Params }) {
  const { client } = session
  const [centers, inbox] = await Promise.all([myCenters(session), client.rpc("my_center_invitations")])
  const incoming = (checked(inbox) ?? []) as Invitation[]
  const center = selectCenter(centers, params.centro)
  const owner = center?.access === "owner"
  const [team, invitations] = owner && center ? await Promise.all([
    client.rpc("center_roster", { p_center: center.id }),
    client.from("center_invitations").select("*").eq("center_id", center.id).order("created_at", { ascending: false }).limit(50),
  ]) : [null, null]

  return <>
    <PageHeader title="Equipo del centro" description="Acepta invitaciones o administra los accesos de un centro del que eres titular." />
    <CenterSelector centers={centers} active={center?.id} path="/portal/equipo" />
    {incoming.length > 0 && <Panel title="Invitaciones recibidas" className="mb-5">
      <div className="divide-y divide-line">{incoming.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div><p className="font-bold">{item.center_name}</p><p className="text-sm text-muted">Permiso de {statusLabel[item.access_role]?.toLowerCase()} · Expira el {date.format(new Date(item.expires_at))}</p></div>
        <QuickAction intent="center_invitation_accept" data={{ id: item.id }} submit="Aceptar invitación" />
      </div>)}</div>
    </Panel>}
    {center && owner && team && invitations ? <div className="grid items-start gap-5 xl:grid-cols-2">
      <Panel title={`Integrantes · ${center.name}`}>
        <div className="divide-y divide-line">
          {((checked(team) ?? []) as Roster[]).map((member) => <div className="grid gap-2 py-4" key={member.user_id}>
            <div className="flex flex-wrap items-center gap-2"><p className="font-bold">{member.display_name}</p><Status value={member.role} /></div>
            {member.role !== "owner" && <ActionForm action={portalAction.bind(null, "center_member")} compact submit="Actualizar acceso">
              <input type="hidden" name="center" value={center.id} /><input type="hidden" name="id" value={member.user_id} />
              <Field label={`Permiso de ${member.display_name}`}><Select name="access" choices={[["editor", "Gestión"], ["viewer", "Lectura"], ["remove", "Quitar acceso"]]} defaultValue={member.role} /></Field>
            </ActionForm>}
          </div>)}
        </div>
      </Panel>
      <Panel title="Invitar integrante">
        <p className="mb-4 text-sm leading-6 text-muted">Comparte la instrucción de ingresar como centro médico con el correo invitado. El portal muestra la invitación durante 14 días.</p>
        <ActionForm action={portalAction.bind(null, "center_invite")} submit="Registrar invitación">
          <input type="hidden" name="center" value={center.id} />
          <Field label="Correo de la persona"><Input name="email" type="email" maxLength={254} required /></Field>
          <Field label="Permiso"><Select name="access" choices={[["viewer", "Lectura"], ["editor", "Gestión"]]} /></Field>
        </ActionForm>
        <div className="mt-4 divide-y divide-line">
          {((checked(invitations) ?? []) as SentInvitation[]).map((item) => <div className="grid gap-2 py-3" key={item.id}>
            <p className="break-all text-sm font-bold">{item.email}</p>
            <Status value={item.accepted_at ? "accepted" : item.revoked_at ? "revoked" : new Date(item.expires_at) < new Date() ? "closed" : "pending"} />
            {!item.accepted_at && !item.revoked_at && new Date(item.expires_at) > new Date() && <QuickAction intent="center_invitation_revoke" data={{ id: item.id }} submit="Revocar invitación" />}
          </div>)}
        </div>
      </Panel>
    </div> : incoming.length === 0 && <Empty title={center ? "Gestión reservada al titular" : "Aún no tienes un centro asociado"}>
      {center ? "Puedes consultar el portal con el permiso asignado por tu centro." : "Las invitaciones se muestran aquí cuando coinciden con el correo confirmado de tu cuenta."}
    </Empty>}
  </>
}

export function PreferencesPage({ session }: { session: PortalSession }) {
  return <>
    <PageHeader title="Mi cuenta" description="Consulta tus datos de acceso y administra las comunicaciones que recibes." />
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Panel title="Cuenta y notificaciones">
        <DetailGrid values={[["Nombre", session.profile.display_name], ["Correo de acceso", session.user.email], ["Tipo de cuenta", statusLabel[session.role]]]} />
        <ActionForm className="mt-6 border-t border-line pt-5" action={portalAction.bind(null, "preferences")} submit="Guardar preferencias">
          <label className="flex items-start gap-2 text-sm text-muted">
            <input type="checkbox" className="mt-0.5 size-4 accent-accent" name="email" defaultChecked={session.profile.email_notifications} />
            Recibir avisos de actividad de Redvia por correo.
          </label>
        </ActionForm>
        <Button className="mt-5" asChild variant="outline"><Link href="/seguridad">Verificación en dos pasos <ArrowRight aria-hidden="true" /></Link></Button>
      </Panel>
      <Panel title="Cambiar contraseña">
        <p className="mb-4 text-sm leading-6 text-muted">Después del cambio, el portal solicitará que vuelvas a iniciar sesión.</p>
        <ActionForm action={changePassword} submit="Actualizar contraseña">
          <Field label="Nueva contraseña"><Input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></Field>
          <Field label="Repite la contraseña"><Input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></Field>
        </ActionForm>
      </Panel>
    </div>
  </>
}

export function ProfessionalDetails({ profile, codes }: { profile: Professional; codes: string[] }) {
  return <>
    <DetailGrid values={[
      ["Ubicación", `${profile.commune}, ${regionLabel[profile.region]}`],
      ["Experiencia", `${profile.years_experience} años`],
      ["Especialidades", codes.map((code) => specialtyLabel[code]).join(", ")],
      ["Modalidades", profile.modalities.map((code) => modalityLabel[code]).join(", ")],
      ["Disponibilidad", profile.availability.map((slot) => shifts.find(([code]) => code === slot)?.[1]).join(", ") || "Sin bloques definidos"],
      ["Preferencias de colaboración", profile.preferences.map((code) => collaborationLabel[code]).join(", ") || "Sin preferencias registradas"],
      ["Coincidencias", profile.discoverable ? "Participa" : "Pausadas por el profesional"],
    ]} />
    {profile.bio && <p className="mt-4 whitespace-pre-line border-t border-line pt-4 text-sm leading-6 text-muted">{profile.bio}</p>}
  </>
}

export function readId(value: string) {
  if (!idSchema.safeParse(value).success) notFound()
  return value
}
