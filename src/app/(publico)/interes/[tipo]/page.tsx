import { specialtyLabel } from "@/lib/catalog"
import { leadIsConfigured } from "@/lib/env"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { LeadForm } from "@/components/lead-form"

const titles = { centro: "Incorpora especialistas online a tu centro", especialista: "Encuentra colaboraciones por telemedicina" }
type Params = Promise<{ tipo: string }>
function audience(tipo: string) {
  if (tipo !== "centro" && tipo !== "especialista") notFound()
  return tipo
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: titles[audience((await params).tipo)] }
}

export default async function Interest({ params, searchParams }: { params: Params; searchParams: Promise<{ especialidad?: string }> }) {
  const { especialidad } = await searchParams
  const tipo = audience((await params).tipo)
  const center = tipo === "centro"
  return <section className="marketing-contact"><div className="shell contact-layout">
    <div className="contact-intro">
      <Link href="/" className="auth-back"><ArrowLeft size={16} aria-hidden="true" /> Volver al inicio</Link>
      <p className="marketing-kicker">{center ? "Centros médicos" : "Profesionales especialistas"}</p>
      <h1 className="marketing-title">{titles[tipo]}</h1>
      <p className="marketing-lede">{center ? "Cuéntanos qué especialidades necesitas. El equipo de Redvia te contactará para conocer tus horarios y coordinar una búsqueda." :
        "Cuéntanos desde dónde atiendes y qué horarios puedes ofrecer. El equipo de Redvia te contactará para conversar sobre posibles colaboraciones."}</p>
      <p className="lead-note">Puedes empezar sin crear una cuenta.</p>
    </div>
    <div className="contact-form"><LeadForm key={tipo} center={center} enabled={leadIsConfigured()} initialSpecialty={center && especialidad && Object.hasOwn(specialtyLabel, especialidad) ? especialidad : ""} /></div>
  </div></section>
}

