import { ArrowDown, ArrowRight, Building2, ClipboardList, FileCheck2, Handshake, ShieldCheck, Stethoscope } from "lucide-react"
import { AgreementExample, CompatibilityExample, OpportunityExample, ProposalExample, RequestExample } from "@/components/collaboration-preview"
import { JourneyNavigation } from "@/components/journey-navigation"
import { ClosingBand, MarketingLink, TextLink } from "@/components/marketing"
import { registryUrl } from "@/lib/catalog"

type PageCopy = { title: string; summary: string; body?: string }

const stages = [
  {
    id: "solicitud", label: "Solicitud", title: "Solicitud y perfil", icon: ClipboardList,
    cue: "El centro define su necesidad",
    description: "La búsqueda empieza con una necesidad concreta. Redvia revisa los requisitos de la solicitud antes de abrirla como oportunidad.",
    roles: [
      ["Centro médico", "Crea un borrador con la especialidad, modalidad, horarios y experiencia necesaria. Después lo envía a revisión."],
      ["Profesional", "Define sus especialidades, preferencias de colaboración y disponibilidad semanal."],
    ],
    Example: RequestExample,
  },
  {
    id: "compatibilidad", label: "Compatibilidad", title: "Evaluación y presentación", icon: ShieldCheck,
    cue: "Redvia revisa las coincidencias",
    description: "Redvia compara especialidad, ubicación, modalidad, horarios, experiencia y preferencias. Antes de presentar un perfil, comprueba la especialidad en el registro oficial.",
    roles: [
      ["Profesional", "Puede manifestar interés en una oportunidad compatible y decidir si autoriza la presentación a ese centro."],
      ["Centro médico", "Consulta el perfil cuando el profesional autoriza compartirlo y Redvia aprueba la presentación."],
    ],
    Example: CompatibilityExample,
  },
  {
    id: "propuesta", label: "Propuesta", title: "Propuesta y negociación", icon: Handshake,
    cue: "Ambas partes revisan las condiciones",
    description: "Cuando la presentación está autorizada, Redvia puede emitir una propuesta con las condiciones de colaboración. Centro y profesional consultan la misma versión en sus portales.",
    roles: [
      ["Centro y profesional", "Pueden aceptar, rechazar o enviar una contrapropuesta con cambios sobre las condiciones vigentes."],
      ["Redvia", "Acompaña la negociación y el seguimiento de las versiones."],
    ],
    Example: ProposalExample,
  },
  {
    id: "acuerdo", label: "Acuerdo", title: "Aceptación y acuerdo", icon: FileCheck2,
    cue: "La colaboración se formaliza si hay aceptación mutua",
    description: "El acuerdo se genera cuando centro y profesional aceptan la misma versión. Queda pendiente de firma mientras se formaliza la colaboración.",
    roles: [
      ["Centro y profesional", "Consultan las condiciones pactadas, su vigencia y los documentos asociados."],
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
        <div className="journey-origins" aria-label="Puntos de partida" role="group">
          <div><Building2 size={20} aria-hidden="true" /><span><strong>Centro médico</strong>Describe la atención que necesita</span></div>
          <div><Stethoscope size={20} aria-hidden="true" /><span><strong>Profesional especialista</strong>Indica cómo y cuándo puede colaborar</span></div>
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
        <h2 className="marketing-heading" id="recorrido">De un borrador a un eventual acuerdo</h2>
        <p className="marketing-copy whitespace-pre-line">{body || "Abre cada etapa para ver qué decide cada parte y cómo se refleja en la plataforma."}</p>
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
        <MarketingLink href="/centros-medicos">Encontrar especialistas</MarketingLink>
        <MarketingLink href="/oportunidades" variant="outline">Explorar oportunidades</MarketingLink>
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
            <MarketingLink href="#solicitud">Ver cómo se crea una solicitud</MarketingLink>
            <MarketingLink href="/contacto" variant="outline">Contactar a Redvia</MarketingLink>
          </div>
        </div>
        <RequestExample />
      </div>
    </section>
    <section className="shell marketing-section audience-workflow" id="solicitud">
      <div>
        <h2 className="marketing-heading">La búsqueda parte de tu agenda</h2>
        <p className="marketing-copy whitespace-pre-line">{body || "Planifica qué atención incorporar según los espacios, los horarios y la modalidad que tu centro puede ofrecer."}</p>
        <TextLink href="/como-funciona#etapa-solicitud">Conocer cómo funciona</TextLink>
      </div>
      <ol className="value-path">
        <li><ClipboardList size={23} aria-hidden="true" /><div><h3>Delimita la necesidad</h3><p>Guarda la especialidad, los bloques y los requisitos como borrador antes de enviar la búsqueda a Redvia.</p></div></li>
        <li><ShieldCheck size={23} aria-hidden="true" /><div><h3>Evalúa un perfil con contexto</h3><p>Redvia revisa la compatibilidad. Si autoriza una presentación con el consentimiento del profesional, ves su perfil desde la solicitud.</p></div></li>
        <li><FileCheck2 size={23} aria-hidden="true" /><div><h3>Mantén el seguimiento en un lugar</h3><p>Consulta el estado de cada búsqueda y las propuestas de tu centro sin perder el contexto de la solicitud.</p></div></li>
      </ol>
    </section>
    <section className="audience-review">
      <div className="shell marketing-section audience-workflow audience-workflow--review">
        <ProposalExample />
        <div>
          <h2 className="marketing-heading">Evalúa las condiciones antes de comprometer tu agenda</h2>
          <p className="marketing-copy">Revisa modalidad, pagos y vigencia en la misma propuesta que recibe el especialista. Desde el portal puedes responder o plantear cambios y volver a consultar qué se acordó.</p>
          <TextLink href="/como-funciona#etapa-propuesta">Ver cómo se revisa una propuesta</TextLink>
        </div>
      </div>
    </section>
    <ClosingBand title="¿Tu centro ya tiene una necesidad definida?" summary="Crea una cuenta institucional cuando estés listo para guardar tu primera solicitud." href="/registro?tipo=centro" action="Crear cuenta institucional" />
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
            <MarketingLink href="/oportunidades" variant="light">Explorar oportunidades</MarketingLink>
            <MarketingLink href="#privacidad-perfil" variant="outline">Cómo se comparte mi perfil</MarketingLink>
          </div>
        </div>
        <OpportunityExample />
      </div>
    </section>
    <section className="shell marketing-section audience-workflow" id="privacidad-perfil">
      <div>
        <h2 className="marketing-heading">Decide dónde y cómo colaborar</h2>
        <p className="marketing-copy whitespace-pre-line">{body || "Evalúa si una búsqueda encaja con tu horario y modalidad de atención antes de manifestar interés. Puedes ajustar tu disponibilidad o pausar las coincidencias desde tu perfil."}</p>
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
          <h2 className="marketing-heading">Revisa qué implica aceptar una colaboración</h2>
          <p className="marketing-copy">Antes de decidir, consulta las condiciones de pago y la vigencia. Puedes responder con una contrapropuesta y revisar la versión aceptada desde tu portal.</p>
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
    <ClosingBand title="Prepara tu perfil para nuevas colaboraciones" summary="Indica dónde y cuándo puedes atender para consultar búsquedas compatibles desde tu portal." href="/registro?tipo=profesional" action="Crear perfil profesional" />
  </>
}
