import Image from "next/image"
import Link from "next/link"
import { ArrowRight, ArrowUpRight, Handshake, LockKeyhole, ShieldCheck } from "lucide-react"
import { CollaborationBoard } from "@/components/collaboration-preview"
import { ClosingBand, TextLink } from "@/components/marketing"

const stages = [
  { title: "Escuchamos", text: "Entendemos las necesidades de tu centro." },
  { title: "Conectamos", text: "Encontramos especialistas para atención online." },
  { title: "Coordinamos", text: "Facilitamos una colaboración adaptada a ambas partes." },
]

export default function Home() {
  return <>
    <section className="home-hero">
      <div className="shell home-hero-grid">
        <div className="home-copy">
          <h1 className="home-title">Más especialidades para tu centro médico, <span>sin límites geográficos.</span></h1>
          <p className="home-description">
            Conectamos centros médicos con especialistas que atienden online desde distintas regiones de Chile
          </p>
          <div className="home-actions">
            <Link href="/interes/centro">
              <span><span className="home-action-label">Para centros médicos</span>Incorpora especialistas</span>
              <ArrowUpRight size={22} aria-hidden="true" />
            </Link>
            <Link href="/interes/especialista">
              <span><span className="home-action-label">Para profesionales</span>Amplía tus oportunidades</span>
              <ArrowUpRight size={22} aria-hidden="true" />
            </Link>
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
        <ol className="home-stages" role="list">
          {stages.map(({ title, text }) => <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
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
