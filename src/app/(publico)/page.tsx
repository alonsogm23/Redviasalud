import Link from "next/link"
import { ArrowRight, Handshake, LockKeyhole, MapPin, ShieldCheck } from "lucide-react"
import { CollaborationBoard } from "@/components/collaboration-preview"
import { ClosingBand, MarketingLink, TextLink } from "@/components/marketing"

const stages = [
  { title: "La necesidad guía la búsqueda", text: "El centro define la especialidad, los requisitos y la agenda que necesita cubrir." },
  { title: "Redvia revisa el encaje", text: "Contrastamos los requisitos con las preferencias del especialista y coordinamos la presentación cuando hay autorización." },
  { title: "Ambas partes deciden", text: "Centro y profesional revisan una propuesta común. Si aceptan la misma versión, pueden formalizar un acuerdo." },
]

export default function Home() {
  return <>
    <section className="home-hero">
      <div className="shell home-hero-grid">
        <div className="home-copy">
          <p className="home-location"><MapPin size={16} aria-hidden="true" /> Región de Valparaíso, Chile</p>
          <h1 className="home-title">Conectamos centros <span>y especialistas.</span></h1>
          <p className="home-description">
            Amplía la atención de tu centro médico o encuentra dónde colaborar. Redvia revisa la compatibilidad y acompaña cada propuesta.
          </p>
          <div className="home-actions">
            <MarketingLink href="/centros-medicos">Encontrar especialistas</MarketingLink>
            <MarketingLink href="/oportunidades" variant="outline">Explorar oportunidades</MarketingLink>
          </div>
          <div className="home-process-link"><TextLink href="/como-funciona">Conocer cómo funciona</TextLink></div>
        </div>
        <CollaborationBoard />
      </div>
    </section>

    <div className="home-principles">
      <div className="shell home-principles-inner">
        <Link href="/profesionales#verificacion"><ShieldCheck size={19} aria-hidden="true" /> Verificación de especialidades <ArrowRight size={15} aria-hidden="true" /></Link>
        <Link href="/profesionales#privacidad-perfil"><LockKeyhole size={18} aria-hidden="true" /> Presentaciones autorizadas <ArrowRight size={15} aria-hidden="true" /></Link>
        <Link href="/como-funciona#etapa-propuesta"><Handshake size={19} aria-hidden="true" /> Propuestas con seguimiento <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
    </div>

    <section className="shell marketing-section home-process">
      <div>
        <h2 className="marketing-heading">De una necesidad a una propuesta concreta</h2>
        <p className="marketing-copy">Redvia reúne los requisitos del centro y la disponibilidad del especialista para que ambos evalúen la colaboración con la misma información.</p>
        <TextLink href="/como-funciona#recorrido">Recorrer las etapas</TextLink>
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
            <p>Define la agenda que quieres cubrir. Evalúa perfiles autorizados y revisa las condiciones de colaboración desde tu portal.</p>
            <TextLink href="/centros-medicos">Ver cómo buscar especialistas</TextLink>
          </article>
          <article className="audience-tile audience-tile--professional">
            <p className="marketing-kicker">Profesionales especialistas</p>
            <h3>Colabora con centros compatibles</h3>
            <p>Revisa oportunidades según tu disponibilidad. Tú decides si autorizas cada presentación y si las condiciones te convienen.</p>
            <TextLink href="/profesionales">Ver cómo colaborar como especialista</TextLink>
          </article>
        </div>
      </div>
    </section>
    <ClosingBand title="Explora las especialidades disponibles" summary="Consulta las áreas con las que puedes crear tu perfil o tu solicitud." href="/especialidades" action="Ver especialidades" />
  </>
}
