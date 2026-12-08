import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Building2, ClipboardList, Handshake, HeartPulse, Mail, MapPin, ScanSearch, ShieldCheck, Stethoscope, Video } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { Field, Input, Select, TextArea } from "@/components/ui/fields"
import { registryUrl, specialties } from "@/lib/catalog"
import { sendContact } from "@/lib/contact-action"
import { contactTopics, type PageSlug } from "@/lib/content"

export function PublicTitle({ title, summary, children }: { title: string; summary: string; children?: React.ReactNode }) {
  return (
    <section className="hero-surface border-b border-line">
      <div className="shell py-13 sm:py-18">
        <h1 className="page-title max-w-[19ch]">{title}</h1>
        <p className="mt-5 max-w-[58ch] text-base leading-7 text-muted sm:text-lg">{summary}</p>
        {children}
      </div>
    </section>
  )
}

type Card = { icon: LucideIcon; title: string; description: string }
function FeatureCards({ cards }: { cards: Card[] }) {
  return <div className="grid gap-4 md:grid-cols-3">
    {cards.map(({ icon: Icon, title, description }) => (
      <article key={title} className="surface p-6">
        <span className="icon-tile" aria-hidden="true"><Icon /></span>
        <h2 className="mt-4 text-lg font-extrabold">{title}</h2>
        <p className="mt-2 leading-7 text-muted">{description}</p>
      </article>
    ))}
  </div>
}

const centerCards = [
  { icon: Building2, title: "Define la necesidad", description: "Crea un perfil institucional y describe la especialidad, ubicación, modalidad, horarios y experiencia que requieres." },
  { icon: ShieldCheck, title: "Revisa perfiles autorizados", description: "Redvia revisa coincidencias. Tu centro puede consultar los perfiles que Redvia apruebe, después del consentimiento del profesional." },
  { icon: Handshake, title: "Gestiona acuerdos y accesos", description: "Negocia condiciones, consulta documentos y asigna acceso de gestión o lectura a las personas autorizadas de tu centro." },
]

const professionalCards = [
  { icon: Stethoscope, title: "Define tu perfil", description: "Registra especialidades, experiencia y disponibilidad para jornadas presenciales o telemedicina." },
  { icon: ScanSearch, title: "Evalúa tus oportunidades", description: "Consulta las búsquedas compatibles, manifiesta interés o responde a invitaciones directas de Redvia." },
  { icon: ShieldCheck, title: "Controla quién ve tu información", description: "Tú decides si autorizas a cada centro a ver tu perfil profesional. Puedes retirar el consentimiento desde el portal." },
]

const faqs = [
  ["¿Qué hace Redvia Salud?", "Redvia coordina oportunidades de colaboración entre centros médicos y profesionales especialistas. Revisa coincidencias y apoya la negociación y el seguimiento comercial."],
  ["¿En qué lugares opera Redvia?", "El trabajo comienza en la Región de Valparaíso. Las solicitudes se organizan por comuna y región, y las colaboraciones pueden ser presenciales o por telemedicina."],
  ["¿Cómo verifican a los profesionales?", "El equipo consulta el Registro Nacional de Prestadores Individuales de Salud para constatar la habilitación y las especialidades inscritas. El resultado se registra por especialidad."],
  ["¿Quién puede ver mi perfil profesional?", "Tú y el equipo autorizado de Redvia pueden consultar tu perfil. Un centro accede a los datos profesionales necesarios para evaluar una colaboración cuando tú autorizas esa presentación y Redvia la aprueba."],
  ["¿Cómo se definen las condiciones del acuerdo?", "Centro y profesional revisan la misma versión de la propuesta. Cada colaboración puede tener su modalidad, vigencia, arancel, comisión y condiciones de pago."],
  ["¿Puedo reservar o pagar una consulta por Redvia?", "La plataforma apoya la coordinación comercial entre centros y especialistas. Para reservar una consulta o pagar una prestación, debes comunicarte con el centro o profesional que la presta."],
]

export function PublicPageBody({ slug, editedBody }: { slug: PageSlug; editedBody?: string }) {
  if (slug === "contacto") {
    return <div className="grid items-start gap-8 lg:grid-cols-[1.3fr_.7fr]">
      <div className="surface p-5 sm:p-8">
        <h2 className="mb-5 text-xl font-extrabold">Envíanos un mensaje</h2>
        {editedBody && <p className="mb-5 whitespace-pre-line leading-7 text-muted">{editedBody}</p>}
        <ActionForm action={sendContact} submit="Enviar mensaje" captcha>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre"><Input name="name" autoComplete="name" required minLength={2} maxLength={120} /></Field>
            <Field label="Correo electrónico"><Input name="email" type="email" autoComplete="email" required maxLength={254} /></Field>
          </div>
          <Field label="Motivo"><Select name="topic" choices={contactTopics} placeholder="Selecciona un motivo" required /></Field>
          <Field label="Mensaje" hint="Para resguardar tu privacidad, evita incluir datos de pacientes o antecedentes clínicos.">
            <TextArea name="message" required minLength={10} maxLength={2400} rows={5} />
          </Field>
          <label className="flex items-start gap-2 text-sm text-muted">
            <input name="privacy" type="checkbox" className="mt-0.5 size-4 accent-accent" required />
            <span>Leí la <Link href="/privacidad" className="font-bold text-accent underline">política de privacidad</Link>.</span>
          </label>
        </ActionForm>
      </div>
      <aside className="rounded-2xl bg-[#edf6ef] p-6 sm:p-8">
        <span className="icon-tile bg-white" aria-hidden="true"><Mail /></span>
        <h2 className="mt-4 text-lg font-extrabold">Consultas comerciales y de la plataforma</h2>
        <p className="mt-2 leading-7 text-muted">Usa este canal para hablar con Redvia. Las solicitudes de colaboración y propuestas también se pueden gestionar desde el portal.</p>
        <p className="mt-5 flex items-center gap-2 text-sm font-bold text-accent"><MapPin size={17} aria-hidden="true" /> Región de Valparaíso, Chile</p>
      </aside>
    </div>
  }
  if (slug === "especialidades") {
    const groups = [...new Set(specialties.map(([, , group]) => group))]
    return <>
      {editedBody && <p className="mb-6 max-w-3xl whitespace-pre-line leading-7 text-muted">{editedBody}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {groups.map((group) => <section key={group} className="surface p-6">
          <h2 className="flex items-center gap-3 text-lg font-extrabold"><span className="icon-tile" aria-hidden="true"><HeartPulse /></span>{group}</h2>
          <ul className="mt-4 grid gap-1">{specialties.filter(([, , category]) => category === group).map(([code, name]) =>
            <li key={code}><Link className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm font-bold text-accent hover:bg-mint" href={`/oportunidades?especialidad=${code}`}>{name}<ArrowRight size={16} aria-hidden="true" /></Link></li>
          )}</ul>
        </section>)}
      </div>
    </>
  }
  if (editedBody) return <div className="prose-copy max-w-3xl whitespace-pre-line">{editedBody}</div>

  switch (slug) {
    case "como-funciona":
      return <>
        <FeatureCards cards={[
          { icon: ClipboardList, title: "Publica una solicitud o crea tu perfil", description: "El centro indica la especialidad que busca. El profesional registra su experiencia, disponibilidad y modalidades preferidas." },
          { icon: ScanSearch, title: "Redvia revisa y presenta coincidencias", description: "Revisamos la compatibilidad según requisitos, especialidad, ubicación y horarios. Cada presentación requiere verificación y autorización." },
          { icon: Handshake, title: "Acuerda los términos", description: "Las partes revisan las condiciones, intercambian propuestas y pueden dejar registrado el acuerdo y su vigencia en el portal." },
        ]} />
        <div className="mt-7 flex flex-wrap gap-3"><Button asChild><Link href="/registro?tipo=centro">Registrar mi centro</Link></Button><Button asChild variant="outline"><Link href="/registro?tipo=profesional">Crear perfil profesional</Link></Button></div>
      </>
    case "centros-medicos":
      return <FeatureCards cards={centerCards} />
    case "profesionales":
      return <>
        <FeatureCards cards={professionalCards} />
        <section className="surface mt-6 p-6">
          <h2 className="text-xl font-extrabold">Verificación de especialidad</h2>
          <p className="mt-2 max-w-3xl leading-7 text-muted">Solicita la verificación con tu número de inscripción. Redvia contrasta tu nombre y especialidad con el Registro Nacional de Prestadores Individuales de Salud antes de autorizar una presentación.</p>
          <Link className="mt-4 inline-flex items-center gap-2 text-sm font-extrabold text-accent hover:underline" href={registryUrl} target="_blank" rel="noreferrer">Consultar el registro oficial <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
      </>
    case "nosotros":
      return <div className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <h2 className="section-title">Una red que comienza en Valparaíso</h2>
          <p className="mt-4 leading-7 text-muted">Acompañamos al centro que busca ampliar su oferta y al especialista que quiere encontrar nuevas oportunidades de colaboración.</p>
          <p className="mt-3 leading-7 text-muted">Revisamos la compatibilidad de cada oportunidad y ayudamos a que ambas partes definan las condiciones comerciales, ya sea para atención presencial o para telemedicina.</p>
        </div>
        <div className="relative aspect-[1.5] overflow-hidden rounded-2xl bg-mint">
          <Image src="/valparaiso.webp" alt="Vista ilustrativa de los cerros y el puerto de Valparaíso" fill sizes="(max-width: 767px) 90vw, 600px" className="object-cover" />
        </div>
      </div>
    case "preguntas-frecuentes":
      return <div className="mx-auto max-w-3xl space-y-3">
        {faqs.map(([question, answer]) => <details className="surface px-5 py-4" key={question}>
          <summary className="cursor-pointer font-bold">{question}</summary><p className="pt-3 leading-7 text-muted">{answer}</p>
        </details>)}
        <Button variant="outline" asChild><Link href="/contacto">Hacer otra consulta <ArrowRight aria-hidden="true" /></Link></Button>
      </div>
    case "privacidad":
      return <article className="prose-copy max-w-3xl">
        <h2>Qué información se utiliza</h2>
        <p>Tratamos datos de identificación y contacto, perfiles institucionales y profesionales, disponibilidad, antecedentes de verificación, comunicaciones y registros de acuerdos. Los registros técnicos y de auditoría ayudan a proteger la plataforma y dar seguimiento a cambios.</p>
        <h2>Para qué se utiliza</h2>
        <p>Utilizamos estos datos para administrar cuentas, verificar inscripciones profesionales, coordinar colaboraciones, responder consultas y mantener la seguridad. Los correos de actividad comercial se pueden activar o desactivar en el portal. Los mensajes de acceso, confirmación y recuperación forman parte del servicio de autenticación.</p>
        <h2>Acceso y comunicación de datos</h2>
        <p>El acceso se restringe según la función de cada usuario. Ante una posible colaboración, el centro recibe los datos profesionales necesarios después del consentimiento del profesional y la aprobación de Redvia. Los proveedores de infraestructura, autenticación, verificación de formularios y entrega de correo procesan información para prestar esos servicios.</p>
        <h2>Conservación y derechos</h2>
        <p>Conservamos los datos durante el tiempo necesario para gestionar la cuenta, los acuerdos, la seguridad y las obligaciones aplicables. Puedes solicitar acceso, rectificación o eliminación de datos, o consultar por cualquier otro derecho aplicable, mediante el <Link href="/contacto">formulario de contacto</Link>. Puedes retirar el consentimiento para compartir un perfil desde el portal.</p>
        <h2>Datos de pacientes</h2>
        <p>Utiliza la plataforma solo para información necesaria para la coordinación comercial. Evita adjuntar o ingresar fichas, datos clínicos o información de pacientes.</p>
      </article>
    case "terminos":
      return <article className="prose-copy max-w-3xl">
        <h2>Alcance del servicio</h2>
        <p>Redvia Salud coordina y facilita relaciones comerciales entre centros médicos y profesionales. Cada centro y profesional es responsable de las prestaciones y del cumplimiento de las obligaciones aplicables a su ejercicio.</p>
        <h2>Cuentas y autorización</h2>
        <p>Utiliza datos actuales y veraces. Las personas que administren una cuenta institucional deben contar con autorización del centro. Protege tus credenciales y comunica cualquier sospecha de uso indebido.</p>
        <h2>Propuestas y acuerdos</h2>
        <p>Las propuestas expresan condiciones que las partes pueden revisar y negociar. La colaboración se formaliza mediante los instrumentos que correspondan a cada acuerdo. La plataforma permite registrar las versiones aceptadas y los documentos asociados.</p>
        <h2>Uso adecuado</h2>
        <p>Resguarda la confidencialidad de los perfiles y acuerdos. Usa la información compartida únicamente para evaluar o gestionar la colaboración correspondiente. Para consultas, utiliza nuestro <Link href="/contacto">formulario de contacto</Link>.</p>
      </article>
  }
}

export function AudienceActions({ slug }: { slug: PageSlug }) {
  if (slug !== "centros-medicos" && slug !== "profesionales") return null
  return <div className="mt-7 flex flex-wrap gap-3">
    <Button size="lg" asChild>
      <Link href={slug === "centros-medicos" ? "/registro?tipo=centro" : "/registro?tipo=profesional"}>
        {slug === "centros-medicos" ? "Registrar mi centro" : "Crear perfil profesional"} <ArrowRight aria-hidden="true" />
      </Link>
    </Button>
    <Button size="lg" variant="outline" asChild>
      <Link href={slug === "centros-medicos" ? "/contacto" : "/oportunidades"}>
        {slug === "centros-medicos" ? <Building2 aria-hidden="true" /> : <Video aria-hidden="true" />}
        {slug === "centros-medicos" ? "Contactar a Redvia" : "Ver oportunidades"}
      </Link>
    </Button>
  </div>
}
