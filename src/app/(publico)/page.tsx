import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight, ArrowUpRight, Building2, ClipboardList, Handshake, HeartPulse, MapPin,
  ScanSearch, ShieldCheck, Stethoscope, Video, Waypoints,
} from "lucide-react"
import { Button } from "@/components/ui/button"

const pillars = [
  { icon: ShieldCheck, title: "Verificación profesional", description: "Habilitación y especialidad revisadas" },
  { icon: Handshake, title: "Acompañamiento comercial", description: "Desde la búsqueda hasta el acuerdo" },
  { icon: Video, title: "Modalidades flexibles", description: "Atención presencial y telemedicina" },
]
const steps = [
  { icon: ClipboardList, title: "Cuéntanos qué buscas", description: "Crea tu perfil profesional o registra la necesidad de tu centro, con la modalidad y disponibilidad que prefieras." },
  { icon: ScanSearch, title: "Identificamos coincidencias", description: "Redvia revisa especialidad, ubicación, horarios y preferencias para presentar las oportunidades que encajan." },
  { icon: Handshake, title: "Coordina la colaboración", description: "Revisa las propuestas y acuerda las condiciones con el acompañamiento de nuestro equipo." },
]

export default function Home() {
  return (
    <>
      <section className="hero-surface">
        <div className="shell grid items-center gap-10 pt-12 pb-18 lg:grid-cols-[1.025fr_1fr] lg:gap-9 lg:pt-[4.25rem] lg:pb-[5.15rem]">
          <div>
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#cfe6da] bg-[#edf6ef] px-3.5 py-1.5 text-xs font-extrabold text-[#176d60] sm:text-[13px]">
              <MapPin size={15} strokeWidth={2} aria-hidden="true" /> Región de Valparaíso, Chile
            </p>
            <h1 className="max-w-[13ch] text-[clamp(2.65rem,6.6vw,4.55rem)] leading-[1.035] font-extrabold tracking-[-.064em] text-ink">
              Conectamos especialistas. <span className="text-accent">Ampliamos tu atención.</span>
            </h1>
            <p className="mt-6 max-w-[46ch] text-base leading-[1.65] text-muted sm:text-[18px]">
              Vinculamos centros médicos y profesionales especialistas para crear colaboraciones que amplían el acceso a la atención en Chile.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild><Link href="/centros-medicos"><Building2 aria-hidden="true" /> Soy un centro médico <ArrowRight aria-hidden="true" /></Link></Button>
              <Button size="lg" variant="outline" asChild><Link href="/profesionales"><Stethoscope aria-hidden="true" /> Soy profesional <ArrowRight aria-hidden="true" /></Link></Button>
            </div>
          </div>
          <div className="hero-image-frame relative w-full min-w-0 pb-2 lg:ml-auto">
            <div className="relative aspect-[1.25] overflow-hidden rounded-[1.45rem] bg-[#dce9df] lg:aspect-[1.19]">
              <Image src="/colaboracion.webp" alt="Un coordinador de un centro médico y una especialista conversan en una mesa de trabajo" fill preload sizes="(max-width: 1023px) 90vw, 580px" className="hero-photo object-cover" />
            </div>
            <Link href="/como-funciona" className="absolute -bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl border border-[#e4ece8] bg-white px-3.5 py-3 shadow-[0_8px_35px_#16372a16] sm:left-[-.8rem] sm:px-4 sm:py-3.5 hover:border-[#9ec9bb] hover:bg-[#f9fcfa]">
              <span className="icon-tile" aria-hidden="true"><Waypoints /></span>
              <div><p className="text-sm font-extrabold text-ink">Conoce el proceso</p><p className="mt-0.5 text-xs text-muted">De la búsqueda al acuerdo</p></div>
              <ArrowRight size={17} className="shrink-0 text-accent" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Beneficios de Redvia" className="border-y border-line bg-white">
        <div className="shell grid justify-between gap-6 py-7 md:grid-cols-3 md:gap-5 md:py-8">
          {pillars.map(({ icon: Icon, title, description }, index) => (
            <article key={title} className={index > 0 ? "flex items-center gap-3.5 md:border-l md:border-line md:pl-5 lg:pl-9" : "flex items-center gap-3.5"}>
              <span className="icon-tile" aria-hidden="true"><Icon /></span>
              <div><h2 className="text-sm font-extrabold text-ink sm:text-[15px]">{title}</h2><p className="mt-0.5 text-sm text-muted">{description}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="shell py-17 lg:py-22">
        <div className="mx-auto max-w-[47rem] text-center">
          <p className="mb-3 text-xs font-extrabold tracking-[.15em] text-accent uppercase">Cómo funciona</p>
          <h2 className="section-title">De una necesidad a una colaboración</h2>
          <p className="mt-4 text-base leading-7 text-muted sm:text-lg">Un proceso guiado para que centros y especialistas encuentren una forma de trabajar juntos.</p>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }) => (
            <article className="surface p-6 sm:p-7" key={title}>
              <span className="icon-tile" aria-hidden="true"><Icon /></span>
              <h3 className="mt-5 text-[19px] font-extrabold tracking-[-.027em]">{title}</h3>
              <p className="mt-2 text-[15px] leading-6 text-muted">{description}</p>
            </article>
          ))}
        </div>
        <div className="mt-7 text-center">
          <Link className="inline-flex items-center gap-2 text-sm font-extrabold text-accent hover:underline" href="/como-funciona">Conoce el proceso <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>

      <section className="border-y border-line bg-[#f4f8f6] py-16 lg:py-20">
        <div className="shell">
          <h2 className="section-title max-w-3xl">Encuentra tu espacio en Redvia</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <article className="surface p-7 sm:p-9">
              <span className="icon-tile" aria-hidden="true"><Building2 /></span>
              <h3 className="mt-5 text-2xl font-extrabold tracking-tight">Para centros médicos</h3>
              <p className="mt-3 max-w-[42ch] leading-7 text-muted">Incorpora especialistas a tu equipo según la modalidad y los horarios que tu centro necesita.</p>
              <Link className="mt-6 inline-flex items-center gap-2 font-extrabold text-accent hover:underline" href="/centros-medicos">Necesito especialistas <ArrowUpRight size={17} aria-hidden="true" /></Link>
            </article>
            <article className="rounded-2xl bg-[#102c3d] p-7 text-white sm:p-9">
              <span className="icon-tile bg-white/12 text-[#a6e3d2]" aria-hidden="true"><Stethoscope /></span>
              <h3 className="mt-5 text-2xl font-extrabold tracking-tight">Para profesionales</h3>
              <p className="mt-3 max-w-[42ch] leading-7 text-[#c9dce2]">Descubre oportunidades basadas en tu especialidad, disponibilidad y preferencias de colaboración.</p>
              <Link className="mt-6 inline-flex items-center gap-2 font-extrabold text-[#a6e3d2] hover:underline" href="/profesionales">Quiero encontrar oportunidades <ArrowUpRight size={17} aria-hidden="true" /></Link>
            </article>
          </div>
        </div>
      </section>

      <section className="shell py-15 lg:py-20">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[1.5rem] border border-line bg-[#edf6ef] px-6 py-8 sm:px-11 sm:py-11">
          <div className="flex items-start gap-4">
            <span className="icon-tile bg-white" aria-hidden="true"><HeartPulse /></span>
            <div>
              <h2 className="text-[clamp(1.35rem,3vw,2rem)] font-extrabold tracking-[-.045em]">Conoce las especialidades</h2>
              <p className="mt-2 text-muted">Consulta las áreas con las que puedes crear tu perfil o tu solicitud.</p>
            </div>
          </div>
          <Button asChild variant="outline"><Link href="/especialidades">Ver especialidades <ArrowRight aria-hidden="true" /></Link></Button>
        </div>
      </section>
    </>
  )
}
