import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Handshake, LockKeyhole, ShieldCheck, Video } from "lucide-react"
import { CollaborationBoard } from "@/components/collaboration-preview"
import { ClosingBand, MarketingLink, TextLink } from "@/components/marketing"

const stages = [
  { title: "El centro define el bloque online", text: "Indica qué especialidad quiere incorporar y en qué horario necesita atención." },
  { title: "Redvia coordina la presentación", text: "Revisamos la especialidad y la disponibilidad para telemedicina. El profesional autoriza que presentemos su perfil al centro." },
  { title: "Ambas partes acuerdan las condiciones", text: "El centro y el especialista evalúan el horario, los pagos y la vigencia antes de formalizar la colaboración." },
]

export default function Home() {
  return <>
    <section className="home-hero">
      <div className="shell home-hero-grid">
        <div className="home-copy">
          <p className="home-focus"><Video size={18} aria-hidden="true" /> Especialistas por telemedicina</p>
          <h1 className="home-title">Más especialidades para tu centro médico, <span>sin límites geográficos.</span></h1>
          <p className="home-description">
            Conectamos a tu centro médico con especialistas que atienden online desde otras regiones de Chile. Redvia coordina la búsqueda y las condiciones de colaboración.
          </p>
          <div className="home-actions">
            <MarketingLink href="/interes/centro">Soy centro médico · Necesito especialistas online</MarketingLink>
            <MarketingLink href="/interes/especialista" variant="outline">Soy especialista · Busco colaboraciones online</MarketingLink>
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

    <section className="shell marketing-section home-process" aria-labelledby="bloque-online">
      <div className="home-process-intro">
        <h2 className="marketing-heading" id="bloque-online">Un nuevo bloque de atención a distancia</h2>
        <p className="marketing-copy">Un centro en Valparaíso podría abrir una agenda de telemedicina con un especialista en Concepción. Así se prepararía esa colaboración.</p>
      </div>
      <figure className="telemedicine-scene">
        <Image src="/coordinacion-telemedicina.webp" width={1280} height={853} sizes="(max-width: 760px) 94vw, (max-width: 1279px) 50vw, 600px" alt="Una coordinadora de un centro médico conversa por videoconferencia con un especialista en otra localidad." />
        <figcaption>
          <span>Ejemplo ilustrativo</span>
          <dl><div><dt>Centro médico</dt><dd>Valparaíso</dd></div><div><dt>Especialista</dt><dd>Concepción</dd></div></dl>
        </figcaption>
      </figure>
      <div className="home-process-steps">
        <ol className="home-timeline">
          {stages.map(({ title, text }, index) => <li key={title}>
            <span className="timeline-number" aria-hidden="true">{index + 1}</span>
            <div><h3>{title}</h3><p>{text}</p></div>
          </li>)}
        </ol>
        <TextLink href="/como-funciona#recorrido">Recorrer las etapas</TextLink>
      </div>
    </section>

    <section className="home-audience">
      <div className="shell marketing-section">
        <h2 className="marketing-heading home-audience-title">Conectamos especialistas. Ampliamos tu atención.</h2>
        <div className="home-audience-grid">
          <article className="audience-tile audience-tile--center">
            <p className="marketing-kicker">Centros médicos</p>
            <h3>Incorpora especialistas de otras regiones</h3>
            <p>Abre bloques de atención online para especialidades difíciles de cubrir en tu localidad. Revisa cada perfil autorizado y su propuesta.</p>
            <TextLink href="/interes/centro">Solicitar especialistas online</TextLink>
          </article>
          <article className="audience-tile audience-tile--professional">
            <p className="marketing-kicker">Profesionales especialistas</p>
            <h3>Lleva tu especialidad a más localidades</h3>
            <p>Colabora a distancia con distintos centros en los horarios que elijas. Tú decides si autorizas la presentación y si las condiciones te convienen.</p>
            <TextLink href="/interes/especialista">Manifestar mi interés</TextLink>
          </article>
        </div>
      </div>
    </section>
    <ClosingBand title="Explora las especialidades disponibles" summary="Consulta las áreas con las que puedes crear tu perfil o tu solicitud." href="/especialidades" action="Ver especialidades" />
  </>
}
