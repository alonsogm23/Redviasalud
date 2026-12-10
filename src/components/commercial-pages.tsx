import Image from "next/image"
import { ArrowDown, ArrowRight } from "lucide-react"
import { AgreementExample, CompatibilityExample, OpportunityExample, ProposalExample, RequestExample } from "@/components/collaboration-preview"
import { JourneyNavigation } from "@/components/journey-navigation"
import { ClosingBand, MarketingLink, TextLink } from "@/components/marketing"
import { registryUrl } from "@/lib/catalog"

type PageCopy = { title: string; summary: string; body?: string }

const stages = [
  {
    id: "solicitud", label: "Solicitud", title: "Solicitud y perfil",
    cue: "El centro define el bloque online",
    description: "El primer contacto se realiza con un formulario breve. Redvia conversa con ambas partes para precisar la búsqueda. En este ejemplo, un centro de Valparaíso quiere incorporar psiquiatría infantojuvenil por telemedicina los martes por la mañana. Redvia revisa la solicitud antes de abrir la búsqueda.",
    roles: [
      ["Centro médico", "Selecciona Psiquiatría en el catálogo, precisa el requisito infantojuvenil y elige Telemedicina y Martes AM."],
      ["Profesional", "Indica su especialidad, que puede atender a distancia desde Concepción y qué bloques tiene disponibles."],
    ],
    Example: RequestExample,
  },
  {
    id: "compatibilidad", label: "Compatibilidad", title: "Evaluación y presentación",
    cue: "Redvia revisa las coincidencias",
    description: "Para un bloque online, el centro y el especialista pueden estar en regiones distintas. En este ejemplo, se comparan la modalidad, el horario, la experiencia y las preferencias. Antes de presentar el perfil, se debe comprobar en el registro oficial que la especialidad inscrita corresponde al requisito infantojuvenil.",
    roles: [
      ["Profesional", "Puede manifestar interés en una oportunidad compatible y decidir si autoriza la presentación a ese centro."],
      ["Centro médico", "Consulta el perfil cuando el profesional autoriza compartirlo y Redvia aprueba la presentación."],
    ],
    Example: CompatibilityExample,
  },
  {
    id: "propuesta", label: "Propuesta", title: "Propuesta y negociación",
    cue: "Ambas partes revisan las condiciones",
    description: "Tras la presentación autorizada, Redvia coordina una propuesta para el bloque de telemedicina de los martes. El centro y el especialista reciben la misma versión con el horario, las condiciones de pago y la vigencia.",
    roles: [
      ["Centro y profesional", "Pueden aceptar, rechazar o enviar una contrapropuesta con cambios sobre las condiciones vigentes."],
      ["Redvia", "Coordina las condiciones comerciales, incluida la comisión cuando corresponde, y da seguimiento a cada respuesta."],
    ],
    Example: ProposalExample,
  },
  {
    id: "acuerdo", label: "Acuerdo", title: "Aceptación y acuerdo",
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
          <div><strong>Centro en Valparaíso</strong>Busca cubrir los martes AM por telemedicina.</div>
          <div><strong>Especialista en Concepción</strong>Puede atender a distancia ese mismo bloque.</div>
        </div>
        <JourneyNavigation>
          <ol>{stages.map(({ id, label, cue }) => <li key={id}>
            <a href={`#etapa-${id}`}>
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
        {stages.map(({ id, title, description, roles, Example }, index) => <details key={id} name="etapas-colaboracion" open={index === 0}>
          <summary>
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
    <section className="audience-hero">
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
      <ol className="value-path" role="list">
        <li><h3>Abre nuevos bloques de atención</h3><p>Elige la especialidad, la modalidad de telemedicina y los horarios que quieres incorporar a tu agenda.</p></li>
        <li><h3>Considera especialistas de otras regiones</h3><p>Para presentar un perfil se revisan la especialidad y la disponibilidad online, y se requiere la autorización del profesional.</p></li>
        <li><h3>Coordina una propuesta con Redvia</h3><p>Revisa en un solo lugar qué bloque se propone, qué condiciones plantea el especialista y en qué estado está la negociación.</p></li>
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
    <section className="audience-hero">
      <div className="shell audience-hero-grid">
        <div>
          <p className="marketing-kicker">Profesionales especialistas</p>
          <h1 className="marketing-title">{title}</h1>
          <p className="marketing-lede">{summary}</p>
          <div className="marketing-actions">
            <MarketingLink href="/interes/especialista">Ofrecer mi disponibilidad</MarketingLink>
            <MarketingLink href="#privacidad-perfil" variant="outline">Cómo se comparte mi perfil</MarketingLink>
          </div>
        </div>
        <Image
          className="professional-photo"
          src="/redvia-especialista.webp"
          alt="Profesional de salud trabajando en un computador portátil en una consulta iluminada por luz natural."
          width={2048}
          height={1428}
          sizes="(max-width: 640px) calc(100vw - 2.5rem), (max-width: 899px) calc(100vw - 3rem), (max-width: 1264px) 48vw, 600px"
          preload
        />
      </div>
    </section>
    <section className="shell marketing-section audience-workflow" id="privacidad-perfil">
      <div>
        <h2 className="marketing-heading">Distribuye tus bloques entre distintos centros</h2>
        <p className="marketing-copy whitespace-pre-line">{body || "Indica en qué horarios puedes atender por telemedicina. Explora oportunidades en otras localidades, ajusta tu disponibilidad o pausa las coincidencias cuando tu agenda esté completa."}</p>
        <TextLink href="/como-funciona#etapa-compatibilidad">Ver cómo se evalúan las coincidencias</TextLink>
        <div className="profile-consent">
          <h3>Tú autorizas cada presentación</h3>
          <p>Manifestar interés permite que Redvia te considere para una invitación. La presentación de tu perfil requiere tu autorización para ese centro y la aprobación de Redvia.</p>
          <ol className="privacy-path"><li>Interés</li><li><ArrowRight size={14} aria-hidden="true" /> Autorización</li><li><ArrowRight size={14} aria-hidden="true" /> Presentación</li></ol>
        </div>
      </div>
      <OpportunityExample />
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
        <p>La verificación se solicita con el número de inscripción. Para presentar un perfil se requiere comprobar el nombre y la especialidad en el Registro Nacional de Prestadores Individuales de Salud.</p>
      </div>
      <TextLink href={registryUrl} external>Consultar el registro oficial</TextLink>
    </section>
    <ClosingBand title="Conversemos sobre tu disponibilidad" summary="Indica tu especialidad y los horarios aproximados que puedes dedicar a telemedicina." href="/interes/especialista" action="Manifestar mi interés" />
  </>
}
