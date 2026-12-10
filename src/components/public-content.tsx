import Image from "next/image"
import Link from "next/link"
import { ArrowRight, ArrowUpRight, ChevronDown, MapPin } from "lucide-react"
import { ActionForm } from "@/components/action-form"
import { CenterPage, ProcessPage, ProfessionalPage } from "@/components/commercial-pages"
import { PublicTitle, TextLink } from "@/components/marketing"
import { Field, Input, Select, TextArea } from "@/components/ui/fields"
import { specialties } from "@/lib/catalog"
import { sendContact } from "@/lib/contact-action"
import { contactTopics, type PageSlug } from "@/lib/content"

type Page = { slug: PageSlug; title: string; summary: string; body?: string }
type PageCopy = Pick<Page, "title" | "summary" | "body">

const specialtyAreas = [...new Set(specialties.map(([, , area]) => area))]

function SpecialtiesPage({ title, summary, body }: PageCopy) {
  return <>
    <PublicTitle label="Catálogo de atención" title={title} summary={summary} />
    <div className="shell marketing-section directory-layout">
      <aside className="directory-index">
        <h2>Áreas de especialidad</h2>
        <nav aria-label="Áreas de especialidad">
          {specialtyAreas.map((area, index) => <a key={area} href={`#area-${index + 1}`}>{area}<ArrowRight size={15} aria-hidden="true" /></a>)}
        </nav>
      </aside>
      <div className="directory-groups">
        {body && <p className="marketing-copy whitespace-pre-line">{body}</p>}
        {specialtyAreas.map((area, index) => <section key={area} id={`area-${index + 1}`}>
          <h2>{area}</h2>
          <ul>{specialties.filter(([, , category]) => category === area).map(([code, name]) =>
            <li key={code}><Link href={`/oportunidades?especialidad=${code}`}>{name}<ArrowUpRight size={17} aria-hidden="true" /></Link></li>,
          )}</ul>
        </section>)}
      </div>
    </div>
  </>
}

function AboutPage({ title, summary, body }: PageCopy) {
  return <>
    <section className="about-hero">
      <div className="shell about-hero-inner">
        <div className="about-intro">
          <p className="marketing-kicker">Quiénes somos</p>
          <h1 className="marketing-title">{title}</h1>
          <p className="marketing-lede">{summary}</p>
        </div>
        <figure className="about-photo">
          <Image src="/valparaiso.webp" alt="Vista ilustrativa de los cerros y el puerto de Valparaíso" fill sizes="(max-width: 899px) 94vw, 1150px" preload />
          <figcaption><MapPin size={16} aria-hidden="true" /> Valparaíso, Chile</figcaption>
        </figure>
      </div>
    </section>
    <section className="shell marketing-section about-story">
      <h2 className="marketing-heading">Una red que comienza en Valparaíso</h2>
      <div>
        <p className="marketing-copy whitespace-pre-line">{body || "Un centro puede necesitar una especialidad que resulta difícil encontrar en su comuna. La telemedicina permite incorporarla con un profesional que atiende desde otra región."}</p>
        {!body && <p className="marketing-copy">Redvia coordina la búsqueda, la presentación autorizada y las condiciones comerciales. El centro y el especialista organizan la prestación médica y el medio de atención.</p>}
        <TextLink href="/como-funciona">Conoce cómo trabajamos</TextLink>
      </div>
    </section>
  </>
}

const faqs = [
  ["¿Qué hace Redvia Salud?", "Redvia conecta a los centros médicos con especialistas que pueden atender online. Revisa la compatibilidad, coordina las presentaciones y acompaña la negociación comercial."],
  ["¿Necesito una cuenta para manifestar interés?", "Puedes enviar el formulario de centro médico o de especialista sin contraseña. El equipo de Redvia te contacta para conocer tu necesidad. Más adelante puedes aceptar una invitación al portal para gestionar una colaboración."],
  ["¿Puede el especialista atender desde otra región?", "Sí. Comenzamos con centros en la Región de Valparaíso. Para una colaboración por telemedicina, el especialista puede estar en otra región de Chile si cumple los requisitos y tiene disponibilidad."],
  ["¿Quién presta la atención online y organiza la videollamada?", "El centro médico y el especialista acuerdan cómo organizar la atención y qué medio utilizarán. El especialista realiza la prestación médica y Redvia coordina la relación comercial."],
  ["¿Cómo verifican a los profesionales?", "Antes de presentar un perfil se debe consultar el Registro Nacional de Prestadores Individuales de Salud para comprobar la habilitación y las especialidades inscritas. La revisión se registra por especialidad."],
  ["¿Quién puede ver mi perfil profesional?", "Tú y el equipo autorizado de Redvia pueden consultar tu perfil. Un centro accede a los datos profesionales necesarios para evaluar una colaboración cuando tú autorizas esa presentación y Redvia la aprueba."],
  ["¿Cómo se definen las condiciones del acuerdo?", "Centro y profesional revisan la misma versión de la propuesta. Cada colaboración puede tener su modalidad, vigencia, arancel, comisión y condiciones de pago."],
  ["¿Puedo reservar o pagar una consulta por Redvia?", "La plataforma apoya la coordinación comercial entre centros y especialistas. Para reservar una consulta o pagar una prestación, debes comunicarte con el centro o profesional que la presta."],
]

function FaqPage({ title, summary, body }: PageCopy) {
  return <section className="shell marketing-section faq-layout">
    <div>
      <p className="marketing-kicker">Centro de ayuda</p>
      <h1 className="marketing-title">{title}</h1>
      <p className="marketing-lede">{summary}</p>
      <TextLink href="/contacto">Hacer otra consulta</TextLink>
    </div>
    {body ? <div className="marketing-article whitespace-pre-line">{body}</div> :
      <div className="marketing-accordion">
        {faqs.map(([question, answer]) => <details key={question} name="preguntas">
          <summary><span>{question}</span><ChevronDown size={20} aria-hidden="true" /></summary><p>{answer}</p>
        </details>)}
      </div>}
  </section>
}

function ContactPage({ title, summary, body }: PageCopy) {
  return <section className="marketing-contact">
    <div className="shell contact-layout">
      <div className="contact-intro">
        <p className="marketing-kicker">Contacto</p>
        <h1 className="marketing-title">{title}</h1>
        <p className="marketing-lede">{summary}</p>
        <p className="contact-location"><MapPin size={18} aria-hidden="true" /> Región de Valparaíso, Chile</p>
        <div className="contact-help"><TextLink href="/preguntas-frecuentes">Preguntas frecuentes</TextLink></div>
      </div>
      <div className="contact-form">
        <h2>Envíanos un mensaje</h2>
        {body && <p className="marketing-copy whitespace-pre-line">{body}</p>}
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
    </div>
  </section>
}

function LegalPage({ slug, title, summary, body }: Page) {
  return <>
    <PublicTitle label="Información legal" title={title} summary={summary} />
    <div className="shell marketing-section legal-layout">
      <nav aria-label="Información legal">
        <Link href="/privacidad" aria-current={slug === "privacidad" ? "page" : undefined}>Política de privacidad</Link>
        <Link href="/terminos" aria-current={slug === "terminos" ? "page" : undefined}>Términos de uso</Link>
      </nav>
      {body ? <article className="marketing-article whitespace-pre-line">{body}</article> : slug === "privacidad" ? (
        <article className="marketing-article">
        <h2>Qué información se utiliza</h2>
        <p>Cuando manifiestas interés, guardamos los datos de contacto, ubicación, especialidades y disponibilidad que indicas junto con tu autorización. El equipo de Redvia los usa para responder y dar seguimiento comercial. Puedes solicitar el retiro de tu autorización mediante el formulario de contacto.</p>
        <p>En los portales tratamos datos de identificación y contacto, perfiles institucionales y profesionales, disponibilidad, antecedentes de verificación, comunicaciones y registros de acuerdos. Los registros técnicos y de auditoría ayudan a proteger la plataforma y dar seguimiento a cambios.</p>
        <h2>Para qué se utiliza</h2>
        <p>Utilizamos estos datos para administrar cuentas, verificar inscripciones profesionales, coordinar colaboraciones, responder consultas y mantener la seguridad. Los correos de actividad comercial se pueden activar o desactivar en el portal. Los mensajes de acceso, confirmación y recuperación forman parte del servicio de autenticación.</p>
        <h2>Acceso y comunicación de datos</h2>
        <p>El acceso se restringe según la función de cada usuario. Ante una posible colaboración, el centro recibe los datos profesionales necesarios después del consentimiento del profesional y la aprobación de Redvia. Los proveedores de infraestructura, autenticación, verificación de formularios y entrega de correo procesan información para prestar esos servicios.</p>
        <h2>Conservación y derechos</h2>
        <p>Conservamos los datos durante el tiempo necesario para gestionar la cuenta, los acuerdos, la seguridad y las obligaciones aplicables. Puedes solicitar acceso, rectificación o eliminación de datos, o consultar por cualquier otro derecho aplicable, mediante el <Link href="/contacto">formulario de contacto</Link>. Puedes retirar el consentimiento para compartir un perfil desde el portal.</p>
        <h2>Datos de pacientes</h2>
        <p>Utiliza la plataforma solo para información necesaria para la coordinación comercial. Evita adjuntar o ingresar fichas, datos clínicos o información de pacientes.</p>
      </article>
      ) : (
        <article className="marketing-article">
        <h2>Alcance del servicio</h2>
        <p>Redvia Salud coordina y facilita relaciones comerciales entre centros médicos y profesionales. Cada centro y profesional es responsable de las prestaciones y del cumplimiento de las obligaciones aplicables a su ejercicio.</p>
        <h2>Cuentas y autorización</h2>
        <p>Utiliza datos actuales y veraces. Las personas que administren una cuenta institucional deben contar con autorización del centro. Protege tus credenciales y comunica cualquier sospecha de uso indebido.</p>
        <h2>Propuestas y acuerdos</h2>
        <p>Las propuestas expresan condiciones que las partes pueden revisar y negociar. La colaboración se formaliza mediante los instrumentos que correspondan a cada acuerdo. La plataforma permite registrar las versiones aceptadas y los documentos asociados.</p>
        <h2>Uso adecuado</h2>
        <p>Resguarda la confidencialidad de los perfiles y acuerdos. Usa la información compartida únicamente para evaluar o gestionar la colaboración correspondiente. Para consultas, utiliza nuestro <Link href="/contacto">formulario de contacto</Link>.</p>
      </article>
      )}
    </div>
  </>
}

const pageDesigns = {
  "como-funciona": ProcessPage,
  "centros-medicos": CenterPage,
  profesionales: ProfessionalPage,
  especialidades: SpecialtiesPage,
  nosotros: AboutPage,
  "preguntas-frecuentes": FaqPage,
  contacto: ContactPage,
  privacidad: LegalPage,
  terminos: LegalPage,
}

export function PublicPage({ page }: { page: Page }) {
  const Design = pageDesigns[page.slug]
  return <Design {...page} />
}
