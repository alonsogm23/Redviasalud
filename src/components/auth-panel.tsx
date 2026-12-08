import Link from "next/link"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { authIsConfigured } from "@/lib/env"

export function AuthPanel({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <section className="hero-surface">
    <div className="shell py-10 sm:py-15">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-accent hover:underline"><ArrowLeft size={16} aria-hidden="true" /> Volver al inicio</Link>
      <div className="mx-auto mt-6 grid max-w-4xl overflow-hidden rounded-2xl border border-line bg-white shadow-[0_8px_50px_#18432b0d] md:grid-cols-[1.25fr_.75fr]">
        <div className="p-6 sm:p-9">
          <h1 className="text-3xl font-extrabold tracking-[-.05em]">{title}</h1>
          <p className="mt-2 leading-6 text-muted">{description}</p>
          {!authIsConfigured() && <p className="mt-4 rounded-lg border border-line bg-[#f7faf8] p-3 text-sm text-muted">El acceso al portal aún no está habilitado en este entorno.</p>}
          <div className="mt-6">{children}</div>
        </div>
        <div className="hidden bg-[#102c3d] p-8 text-white md:flex md:flex-col md:justify-center">
          <span className="icon-tile bg-white/10 text-[#a6e3d2]" aria-hidden="true"><ShieldCheck /></span>
          <p className="mt-5 font-heading text-2xl leading-tight font-extrabold">Tu espacio de colaboración</p>
          <p className="mt-3 text-sm leading-6 text-[#c8d9df]">Gestiona tu perfil, revisa oportunidades y sigue tus acuerdos en el portal de Redvia Salud.</p>
        </div>
      </div>
    </div>
  </section>
}
