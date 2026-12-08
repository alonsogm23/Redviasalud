import Image from "next/image"
import Link from "next/link"
import {
  ArrowDown, ArrowRight, ArrowUpRight, Building2, CalendarDays, Check, ChevronDown, FileCheck2, Handshake,
  MapPin, ShieldCheck, Stethoscope,
} from "lucide-react"
import { ActionForm } from "@/components/action-form"
import { Brand } from "@/components/brand"
import { ClosingBand, MarketingLink, PublicTitle, TextLink } from "@/components/marketing"
import { Field, Input, Select, TextArea } from "@/components/ui/fields"
import { registryUrl, specialties } from "@/lib/catalog"
import { sendContact } from "@/lib/contact-action"
import { contactTopics, type PageSlug } from "@/lib/content"

type Page = { slug: PageSlug; title: string; summary: string; body?: string }
type PageCopy = Pick<Page, "title" | "summary" | "body">

const processStages = [
  {
    title: "Solicitud y perfil",
    text: "El centro indica la especialidad que necesita, la ubicación, la modalidad y los horarios. El profesional registra su experiencia, disponibilidad y preferencias.",
  },
  {
    title: "Evaluación de compatibilidad",
    text: "Redvia contrasta requisitos, especialidad, ubicación y disponibilidad. La verificación de la especialidad y el consentimiento del profesional son necesarios para presentar su perfil.",
  },
  {
    title: "Negociación y acuerdo",
    text: "Centro y profesional revisan la propuesta comercial, acuerdan las condiciones y pueden registrar la vigencia y los documentos de la colaboración en el portal.",
  },
]

function ProcessPage({ title, summary, body }: PageCopy) {
  return <>
    <section className="process-hero">
      <div className="shell process-hero-grid">
        <div>
          <p className="marketing-kicker">El proceso de colaboración</p>
          <h1 className="marketing-title">{title}</h1>
          <p className="marketing-lede">{summary}</p>
        </div>
        <div className="process-map" role="group" aria-label="Centros y especialistas se conectan mediante Redvia">
          <div className="process-inputs">
            <div className="process-node"><Building2 size={20} aria-hidden="true" /><div><strong>Centro médico</strong><span>Publica su solicitud</span></div></div>
            <div className="process-node"><Stethoscope size={20} aria-hidden="true" /><div><strong>Especialista</strong><span>Registra su perfil</span></div></div>
          </div>
          <div className="process-connections" aria-hidden="true"><span /><span /></div>
          <div className="process-hub"><Brand surface="dark" variant="symbol" /><div><strong>Redvia Salud</strong><span>Evalúa la coincidencia</span></div></div>
          <ArrowDown className="process-arrow" size={19} aria-hidden="true" />
          <div className="process-result"><Handshake size={20} aria-hidden="true" /><div><strong>Propuesta de colaboración</strong><span>Las partes acuerdan las condiciones</span></div></div>
        </div>
      </div>
    </section>
    <section className="shell marketing-section process-details">
      <div>
        <h2 className="marketing-heading">Qué sucede en cada etapa</h2>
        <p className="marketing-copy whitespace-pre-line">{body || "La conexión requiere información de ambas partes, una revisión de Redvia y una decisión compartida. Explora cada paso."}</p>
      </div>
      <div className="marketing-accordion">
        {processStages.map(({ title, text }, index) => <details key={title} name="etapas-colaboracion" open={index === 0}>
          <summary><span className="accordion-index" aria-hidden="true">{index + 1}</span><span>{title}</span><ChevronDown size={20} aria-hidden="true" /></summary>
          <p>{text}</p>
        </details>)}
      </div>
    </section>
    <section className="shell process-action-band">
      <strong>Empieza según tu perfil</strong>
      <div className="marketing-actions">
        <MarketingLink href="/registro?tipo=centro">Registrar mi centro</MarketingLink>
        <MarketingLink href="/registro?tipo=profesional" variant="outline">Crear perfil profesional</MarketingLink>
      </div>
    </section>
  </>
}

const centerSteps = [
  { title: "Amplía las especialidades de tu centro", text: "Describe la atención que buscas incorporar y especifica modalidad, ubicación, horarios y experiencia requerida." },
  { title: "Evalúa perfiles compatibles", text: "Redvia revisa coincidencias y presenta perfiles verificados que cuentan con autorización del profesional." },
  { title: "Gestiona las propuestas", text: "Revisa condiciones, realiza contrapropuestas y consulta tus acuerdos desde el portal institucional." },
]

function CenterPage({ title, summary, body }: PageCopy) {
  return <>
    <section className="audience-hero audience-hero--center">
      <div className="shell audience-hero-grid">
        <div>
          <p className="marketing-kicker">Centros médicos</p>
          <h1 className="marketing-title">{title}</h1>
          <p className="marketing-lede">{summary}</p>
          <div className="marketing-actions">
            <MarketingLink href="/registro?tipo=centro">Registrar mi centro</MarketingLink>
            <MarketingLink href="/contacto" variant="outline">Contactar a Redvia</MarketingLink>
          </div>
        </div>
        <figure className="audience-figure">
          <Image src="/redvia-centro.webp" alt="Recepción luminosa de un centro médico" fill sizes="(max-width: 899px) 94vw, 560px" preload />
          <figcaption><Building2 size={18} aria-hidden="true" /> Atención presencial y por telemedicina</figcaption>
        </figure>
      </div>
    </section>
    {body ? <div className="shell marketing-section"><div className="marketing-article whitespace-pre-line">{body}</div></div> :
      <section className="shell marketing-section center-workflow">
        <aside className="request-specimen">
          <div className="specimen-header"><FileCheck2 size={22} aria-hidden="true" /><h2>Qué puedes definir en tu solicitud</h2></div>
          <ul>
            <li><Check size={17} aria-hidden="true" /> Especialidad y experiencia</li>
            <li><Check size={17} aria-hidden="true" /> Ubicación y modalidad</li>
            <li><Check size={17} aria-hidden="true" /> Disponibilidad y horarios</li>
            <li><Check size={17} aria-hidden="true" /> Forma de colaboración</li>
          </ul>
        </aside>
        <div className="editorial-list">
          {centerSteps.map(({ title, text }) => <article key={title}><h2>{title}</h2><p>{text}</p></article>)}
        </div>
      </section>}
    <ClosingBand title="Empieza con una solicitud" summary="Cuéntanos qué necesita tu centro y coordina la búsqueda desde el portal." href="/registro?tipo=centro" action="Crear cuenta institucional" />
  </>
}

function ProfessionalPage({ title, summary, body }: PageCopy) {
  return <>
    <section className="audience-hero audience-hero--professional">
      <div className="shell audience-hero-grid">
        <div>
          <p className="marketing-kicker">Profesionales especialistas</p>
          <h1 className="marketing-title">{title}</h1>
          <p className="marketing-lede">{summary}</p>
          <div className="marketing-actions">
            <MarketingLink href="/registro?tipo=profesional" variant="light">Crear perfil profesional</MarketingLink>
            <MarketingLink href="/oportunidades" variant="outline">Ver oportunidades</MarketingLink>
          </div>
        </div>
        <figure className="audience-figure professional-portrait">
          <Image src="/redvia-especialista.webp" alt="Especialista revisando su agenda en una consulta" fill sizes="(max-width: 899px) 94vw, 560px" preload />
        </figure>
      </div>
    </section>
    {body ? <div className="shell marketing-section"><div className="marketing-article whitespace-pre-line">{body}</div></div> :
      <section className="shell marketing-section professional-benefits">
        <article className="professional-schedule">
          <CalendarDays size={25} aria-hidden="true" />
          <h2>Colabora con flexibilidad</h2>
          <p>Define tu disponibilidad para jornadas presenciales o telemedicina. Explora búsquedas compatibles y decide cuáles te interesan.</p>
          <TextLink href="/oportunidades">Explora las oportunidades</TextLink>
        </article>
        <article className="professional-privacy">
          <ShieldCheck size={25} aria-hidden="true" />
          <h2>Tú autorizas cada presentación</h2>
          <p>Redvia consulta las coincidencias. Tu perfil se comparte con un centro cuando autorizas la presentación y Redvia la aprueba.</p>
          <ol className="privacy-path">
            <li>Perfil privado</li><li>Tu autorización</li><li>Presentación al centro</li>
          </ol>
        </article>
      </section>}
    <section id="verificacion" className="shell marketing-section marketing-section--compact verification-panel">
      <div>
        <p className="marketing-kicker">Confianza profesional</p>
        <h2>Verificación de especialidad</h2>
        <p>Solicita la verificación con tu número de inscripción. Redvia contrasta tu nombre y especialidad con el Registro Nacional de Prestadores Individuales de Salud antes de autorizar una presentación.</p>
      </div>
      <TextLink href={registryUrl} external>Consultar el registro oficial</TextLink>
    </section>
  </>
}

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
        <p className="marketing-copy whitespace-pre-line">{body || "Acompañamos al centro que busca ampliar su oferta y al especialista que quiere encontrar nuevas oportunidades de colaboración."}</p>
        {!body && <p className="marketing-copy">Revisamos la compatibilidad de cada oportunidad y ayudamos a que ambas partes definan las condiciones comerciales, ya sea para atención presencial o para telemedicina.</p>}
        <TextLink href="/como-funciona">Conoce cómo trabajamos</TextLink>
      </div>
    </section>
  </>
}

const faqs = [
  ["¿Qué hace Redvia Salud?", "Redvia coordina oportunidades de colaboración entre centros médicos y profesionales especialistas. Revisa coincidencias y apoya la negociación y el seguimiento comercial."],
  ["¿En qué lugares opera Redvia?", "El trabajo comienza en la Región de Valparaíso. Las solicitudes se organizan por comuna y región, y las colaboraciones pueden ser presenciales o por telemedicina."],
  ["¿Cómo verifican a los profesionales?", "El equipo consulta el Registro Nacional de Prestadores Individuales de Salud para constatar la habilitación y las especialidades inscritas. El resultado se registra por especialidad."],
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
