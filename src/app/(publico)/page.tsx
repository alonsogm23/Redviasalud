import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight, Building2, Handshake, MapPin, ShieldCheck, Stethoscope, Video,
} from "lucide-react"
import { ClosingBand, MarketingLink, TextLink } from "@/components/marketing"

const stages = [
  { title: "Define qué buscas", text: "El centro indica qué especialista necesita. El profesional registra su experiencia y disponibilidad." },
  { title: "Revisamos la compatibilidad", text: "Comparamos especialidad, ubicación, modalidad y horarios. Cada presentación requiere autorización." },
  { title: "Acuerda cómo colaborar", text: "Las partes revisan las condiciones y pueden formalizar el acuerdo desde el portal con el acompañamiento de Redvia." },
]

function CollaborationNetwork() {
  return <figure className="home-network" aria-label="Redvia coordina la conexión entre centros médicos y especialistas">
    <div className="network-track network-track--center" aria-hidden="true" />
    <div className="network-track network-track--professional" aria-hidden="true" />
    <div className="network-node network-node--center">
      <Image src="/redvia-centro.webp" alt="" fill sizes="(max-width: 720px) 48vw, 300px" preload className="network-photo" />
      <span className="network-node-label"><Building2 size={15} aria-hidden="true" /> Centros médicos</span>
    </div>
    <div className="network-node network-node--professional">
      <Image src="/redvia-especialista.webp" alt="" fill sizes="(max-width: 720px) 48vw, 300px" preload className="network-photo" />
      <span className="network-node-label"><Stethoscope size={15} aria-hidden="true" /> Especialistas</span>
    </div>
    <div className="network-hub">
      <Image src="/marca/isotipo-oscuro.webp" alt="" width={24} height={19} unoptimized />
      <span>Redvia Salud</span>
    </div>
    <figcaption className="network-modalities"><span aria-hidden="true" /> Presencial <span className="network-divider" aria-hidden="true" /> Telemedicina</figcaption>
  </figure>
}

export default function Home() {
  return <>
    <section className="home-hero">
      <div className="shell home-hero-grid">
        <div className="home-copy">
          <p className="home-location"><MapPin size={16} aria-hidden="true" /> Región de Valparaíso, Chile</p>
          <h1 className="home-title">Conectamos especialistas. <span>Ampliamos tu atención.</span></h1>
          <p className="home-description">
            Ayudamos a centros médicos y profesionales especialistas a encontrar colaboradores, evaluar la compatibilidad y llegar a un acuerdo.
          </p>
          <div className="home-actions">
            <MarketingLink href="/centros-medicos">Soy un centro médico</MarketingLink>
            <MarketingLink href="/profesionales" variant="outline">Soy profesional especialista</MarketingLink>
          </div>
        </div>
        <CollaborationNetwork />
      </div>
    </section>

    <div className="home-principles">
      <div className="shell home-principles-inner">
        <Link href="/profesionales#verificacion"><ShieldCheck size={19} aria-hidden="true" /> Verificación de especialidades <ArrowRight size={15} aria-hidden="true" /></Link>
        <Link href="/como-funciona"><Handshake size={18} aria-hidden="true" /> Acompañamiento hasta el acuerdo <ArrowRight size={15} aria-hidden="true" /></Link>
        <Link href="/oportunidades"><Video size={19} aria-hidden="true" /> Presencial y telemedicina <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
    </div>

    <section className="shell marketing-section home-process">
      <div>
        <p className="marketing-kicker">Cómo funciona</p>
        <h2 className="marketing-heading">De una búsqueda a un acuerdo</h2>
        <p className="marketing-copy">Redvia facilita la evaluación y presentación. El centro y el profesional deciden si quieren trabajar juntos y acuerdan las condiciones.</p>
        <TextLink href="/como-funciona">Conoce el proceso completo</TextLink>
      </div>
      <ol className="home-timeline">
        {stages.map(({ title, text }, index) => <li key={title}>
          <span className="timeline-number" aria-hidden="true">{index + 1}</span>
          <div><h3>{title}</h3><p>{text}</p></div>
        </li>)}
      </ol>
    </section>

    <section className="home-audience">
      <div className="shell marketing-section">
        <h2 className="marketing-heading home-audience-title">Dos formas de hacer crecer la atención</h2>
        <div className="home-audience-grid">
          <article className="audience-tile audience-tile--center">
            <p className="marketing-kicker">Centros médicos</p>
            <h3>Amplía tu oferta de especialidades</h3>
            <p>Busca profesionales según la modalidad, experiencia y disponibilidad que necesita tu centro.</p>
            <TextLink href="/centros-medicos">Necesito especialistas</TextLink>
          </article>
          <article className="audience-tile audience-tile--professional">
            <p className="marketing-kicker">Profesionales especialistas</p>
            <h3>Colabora con centros compatibles</h3>
            <p>Encuentra oportunidades que se ajusten a tus horarios y decide con qué centros compartir tu perfil.</p>
            <TextLink href="/profesionales">Quiero encontrar oportunidades</TextLink>
          </article>
        </div>
      </div>
    </section>
    <ClosingBand title="Explora las especialidades disponibles" summary="Consulta las áreas con las que puedes crear tu perfil o tu solicitud." href="/especialidades" action="Ver especialidades" />
  </>
}
