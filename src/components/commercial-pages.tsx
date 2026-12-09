import { ArrowDown, ArrowRight, Building2, ClipboardList, FileCheck2, Handshake, ShieldCheck, Stethoscope } from "lucide-react"
import { AgreementExample, CompatibilityExample, OpportunityExample, ProposalExample, RequestExample } from "@/components/collaboration-preview"
import { JourneyNavigation } from "@/components/journey-navigation"
import { ClosingBand, MarketingLink, TextLink } from "@/components/marketing"
import { registryUrl } from "@/lib/catalog"

type PageCopy = { title: string; summary: string; body?: string }

const stages = [
  {
    id: "solicitud", label: "Solicitud", title: "Solicitud y perfil", icon: ClipboardList,
    cue: "El centro define el bloque online",
    description: "El primer contacto se realiza con un formulario breve. Redvia conversa con ambas partes para precisar la búsqueda. En este ejemplo, un centro de Valparaíso quiere incorporar psiquiatría infantojuvenil por telemedicina los martes por la mañana. Redvia revisa la solicitud antes de abrir la búsqueda.",
    roles: [
      ["Centro médico", "Selecciona Psiquiatría en el catálogo, precisa el requisito infantojuvenil y elige Telemedicina y Martes AM."],
      ["Profesional", "Indica su especialidad, que puede atender a distancia desde Concepción y qué bloques tiene disponibles."],
    ],
    Example: RequestExample,
  },
  {
    id: "compatibilidad", label: "Compatibilidad", title: "Evaluación y presentación", icon: ShieldCheck,
    cue: "Redvia revisa las coincidencias",
    description: "Para un bloque online, el centro y el especialista pueden estar en regiones distintas. Redvia contrasta la modalidad, el horario, la experiencia y las preferencias. Comprueba en el registro oficial que la especialidad inscrita corresponde al requisito infantojuvenil.",
    roles: [
      ["Profesional", "Puede manifestar interés en una oportunidad compatible y decidir si autoriza la presentación a ese centro."],
      ["Centro médico", "Consulta el perfil cuando el profesional autoriza compartirlo y Redvia aprueba la presentación."],
    ],
    Example: CompatibilityExample,
  },
  {
    id: "propuesta", label: "Propuesta", title: "Propuesta y negociación", icon: Handshake,
    cue: "Ambas partes revisan las condiciones",
    description: "Tras la presentación autorizada, Redvia coordina una propuesta para el bloque de telemedicina de los martes. El centro y el especialista reciben la misma versión con el horario, las condiciones de pago y la vigencia.",
    roles: [
      ["Centro y profesional", "Pueden aceptar, rechazar o enviar una contrapropuesta con cambios sobre las condiciones vigentes."],
      ["Redvia", "Coordina las condiciones comerciales, incluida la comisión cuando corresponde, y da seguimiento a cada respuesta."],
    ],
    Example: ProposalExample,
  },
  {
    id: "acuerdo", label: "Acuerdo", title: "Aceptación y acuerdo", icon: FileCheck2,
    cue: "La colaboración se formaliza si hay aceptación mutua",
    description: "El acuerdo se genera cuando centro y profesional aceptan la misma versión. Queda pendiente de firma mientras se formaliza la colaboración.",
    roles: [
      ["Centro y profesional", "Consultan lo pactado y organizan el inicio de la atención online, incluido el medio que utilizarán para atender."],
      ["Redvia", "Registra el documento de formalización y activa el acuerdo cuando corresponde."],
    ],
    Example: AgreementExample,
  },
]

export function ProcessPage({ title, summary, body }: PageCopy) {
  return <>
    <section className="process-hero">
      <div className="shell journey-hero">
        <div className="journey-intro">
          <h1 className="marketing-title">{title}</h1>
          <p className="marketing-lede">{summary}</p>
        </div>
        <div className="journey-origins" aria-labelledby="caso-ilustrativo" role="group">
          <p id="caso-ilustrativo">Ejemplo ilustrativo · Psiquiatría infantojuvenil</p>
          <div><Building2 size={20} aria-hidden="true" /><span><strong>Centro en Valparaíso</strong>Busca cubrir los martes AM por telemedicina.</span></div>
          <div><Stethoscope size={20} aria-hidden="true" /><span><strong>Especialista en Concepción</strong>Puede atender a distancia ese mismo bloque.</span></div>
        </div>
        <JourneyNavigation>
          <ol>{stages.map(({ id, label, icon: Icon, cue }) => <li key={id}>
            <a href={`#etapa-${id}`}>
              <span className="journey-route-icon"><Icon size={20} aria-hidden="true" /></span>
              <span><strong>{label}</strong><span>{cue}</span></span>
              <ArrowDown className="journey-route-arrow" size={17} aria-hidden="true" />
            </a>
          </li>)}</ol>
        </JourneyNavigation>
      </div>
    </section>
    <section className="shell marketing-section journey-details" aria-labelledby="recorrido">
      <div className="journey-details-intro">
        <h2 className="marketing-heading" id="recorrido">De la solicitud de telemedicina al acuerdo</h2>
        <p className="marketing-copy whitespace-pre-line">{body || "Recorre el caso de psiquiatría infantojuvenil. En cada etapa puedes ver qué revisa Redvia y qué decisiones corresponden al centro y al especialista."}</p>
      </div>
      <div className="journey-steps">
        {stages.map(({ id, title, icon: Icon, description, roles, Example }, index) => <details key={id} name="etapas-colaboracion" open={index === 0}>
          <summary>
            <span className="journey-step-icon"><Icon size={19} aria-hidden="true" /></span>
            <span>{title}</span>
            <ArrowDown size={18} aria-hidden="true" />
          </summary>
          <div className="journey-step-body" id={`etapa-${id}`} tabIndex={-1}>
            <div className="journey-step-copy">
              <p>{description}</p>
              <dl>{roles.map(([role, text]) => <div key={role}><dt>{role}</dt><dd>{text}</dd></div>)}</dl>
            </div>
            <Example />
          </div>
        </details>)}
      </div>
    </section>
    <section className="shell process-action-band">
      <strong>Encuentra tu próxima colaboración</strong>
      <div className="marketing-actions">
        <MarketingLink href="/interes/centro">Solicitar especialistas online</MarketingLink>
        <MarketingLink href="/interes/especialista" variant="outline">Ofrecer mi disponibilidad</MarketingLink>
      </div>
    </section>
  </>
}

export function CenterPage({ title, summary, body }: PageCopy) {
  return <>
    <section className="audience-hero audience-hero--center">
      <div className="shell audience-hero-grid">
        <div>
          <p className="marketing-kicker">Centros médicos</p>
          <h1 className="marketing-title">{title}</h1>
          <p className="marketing-lede">{summary}</p>
          <div className="marketing-actions">
            <MarketingLink href="/interes/centro">Solicitar especialistas online</MarketingLink>
            <MarketingLink href="#solicitud" variant="outline">Ver cómo se crea una solicitud</MarketingLink>
          </div>
        </div>
        <RequestExample />
      </div>
    </section>
    <section className="shell marketing-section audience-workflow" id="solicitud">
      <div>
        <h2 className="marketing-heading">Amplía tu oferta más allá de tu comuna</h2>
        <p className="marketing-copy whitespace-pre-line">{body || "Si una especialidad es difícil de cubrir en tu localidad, puedes abrir un bloque online con un profesional de otra región. Tu centro define la necesidad y Redvia coordina la búsqueda."}</p>
        <TextLink href="/como-funciona#etapa-solicitud">Conocer cómo funciona</TextLink>
      </div>
      <ol className="value-path">
        <li><ClipboardList size={23} aria-hidden="true" /><div><h3>Abre nuevos bloques de atención</h3><p>Elige la especialidad, la modalidad de telemedicina y los horarios que quieres incorporar a tu agenda.</p></div></li>
        <li><ShieldCheck size={23} aria-hidden="true" /><div><h3>Considera especialistas de otras regiones</h3><p>Redvia revisa la especialidad y el horario para atender online. Con la autorización del profesional y la aprobación de Redvia, puedes consultar su perfil.</p></div></li>
        <li><FileCheck2 size={23} aria-hidden="true" /><div><h3>Coordina una propuesta con Redvia</h3><p>Revisa en un solo lugar qué bloque se propone, qué condiciones plantea el especialista y en qué estado está la negociación.</p></div></li>
      </ol>
    </section>
    <section className="audience-review">
      <div className="shell marketing-section audience-workflow audience-workflow--review">
        <ProposalExample />
        <div>
          <h2 className="marketing-heading">Evalúa las condiciones antes de comprometer tu agenda</h2>
          <p className="marketing-copy">Tú y el especialista revisan el bloque online, los pagos y la vigencia en una misma propuesta. Puedes responder o plantear cambios antes de incorporar la especialidad a tu oferta.</p>
          <TextLink href="/como-funciona#etapa-propuesta">Ver cómo se revisa una propuesta</TextLink>
        </div>
      </div>
    </section>
    <ClosingBand title="¿Tu centro ya tiene una necesidad definida?" summary="Déjanos tus datos y las especialidades que te gustaría incorporar." href="/interes/centro" action="Contactar a Redvia" />
  </>
}

export function ProfessionalPage({ title, summary, body }: PageCopy) {
  return <>
    <section className="audience-hero audience-hero--professional">
      <div className="shell audience-hero-grid">
        <div>
          <p className="marketing-kicker">Profesionales especialistas</p>
          <h1 className="marketing-title">{title}</h1>
          <p className="marketing-lede">{summary}</p>
          <div className="marketing-actions">
            <MarketingLink href="/interes/especialista" variant="light">Ofrecer mi disponibilidad</MarketingLink>
            <MarketingLink href="#privacidad-perfil" variant="outline">Cómo se comparte mi perfil</MarketingLink>
          </div>
        </div>
        <OpportunityExample />
      </div>
    </section>
    <section className="shell marketing-section audience-workflow" id="privacidad-perfil">
      <div>
        <h2 className="marketing-heading">Distribuye tus bloques entre distintos centros</h2>
        <p className="marketing-copy whitespace-pre-line">{body || "Indica en qué horarios puedes atender por telemedicina. Explora oportunidades en otras localidades, ajusta tu disponibilidad o pausa las coincidencias cuando tu agenda esté completa."}</p>
        <TextLink href="/como-funciona#etapa-compatibilidad">Ver cómo se evalúan las coincidencias</TextLink>
      </div>
      <div className="profile-consent">
        <span className="profile-consent-icon"><ShieldCheck size={25} aria-hidden="true" /></span>
        <h3>Tú autorizas cada presentación</h3>
        <p>Manifestar interés permite que Redvia te considere para una invitación. La presentación de tu perfil requiere tu autorización para ese centro y la aprobación de Redvia.</p>
        <ol className="privacy-path"><li>Interés</li><li><ArrowRight size={14} aria-hidden="true" /> Autorización</li><li><ArrowRight size={14} aria-hidden="true" /> Presentación</li></ol>
      </div>
    </section>
    <section className="audience-review">
      <div className="shell marketing-section audience-workflow audience-workflow--review">
        <ProposalExample />
        <div>
          <h2 className="marketing-heading">Elige las condiciones de cada colaboración</h2>
          <p className="marketing-copy">Evalúa por separado el bloque online, las condiciones de pago y la vigencia de cada propuesta. Puedes aceptar, rechazar o enviar una contrapropuesta desde tu portal.</p>
          <TextLink href="/como-funciona#etapa-propuesta">Conocer el proceso de negociación</TextLink>
        </div>
      </div>
    </section>
    <section id="verificacion" className="shell marketing-section marketing-section--compact verification-panel">
      <div>
        <h2>Verificación de especialidad</h2>
        <p>Solicita la verificación con tu número de inscripción. Redvia contrasta tu nombre y especialidad con el Registro Nacional de Prestadores Individuales de Salud antes de autorizar una presentación.</p>
      </div>
      <TextLink href={registryUrl} external>Consultar el registro oficial</TextLink>
    </section>
    <ClosingBand title="Conversemos sobre tu disponibilidad" summary="Indica tu especialidad y los horarios aproximados que puedes dedicar a telemedicina." href="/interes/especialista" action="Manifestar mi interés" />
  </>
}
