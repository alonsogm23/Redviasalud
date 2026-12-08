import { MapPin } from "lucide-react"
import Link from "next/link"
import { Brand } from "@/components/brand"

const groups = [
  { title: "Plataforma", links: [["Cómo funciona", "/como-funciona"], ["Centros médicos", "/centros-medicos"], ["Profesionales", "/profesionales"], ["Especialidades", "/especialidades"], ["Oportunidades", "/oportunidades"]] },
  { title: "Redvia Salud", links: [["Nosotros", "/nosotros"], ["Preguntas frecuentes", "/preguntas-frecuentes"], ["Contacto", "/contacto"]] },
  { title: "Información legal", links: [["Privacidad", "/privacidad"], ["Términos de uso", "/terminos"]] },
]

export function SiteFooter() {
  return (
    <footer className="bg-[#102c3d] text-white">
      <div className="shell grid gap-10 py-13 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_.85fr]">
        <div>
          <Brand light />
          <p className="mt-5 max-w-56 text-sm leading-6 text-[#c8d9df]">Conectamos especialistas.<br /> Ampliamos tu atención.</p>
          <p className="mt-5 flex items-center gap-2 text-sm text-[#a6dfd0]"><MapPin size={16} aria-hidden="true" /> Valparaíso, Chile</p>
        </div>
        {groups.map(({ title, links }) => (
          <nav key={title} aria-label={title} className="grid content-start gap-3">
            <h2 className="mb-1 text-sm font-extrabold">{title}</h2>
            {links.map(([label, href]) => <Link key={href} href={href} className="w-fit text-sm text-[#c8d9df] hover:text-white hover:underline">{label}</Link>)}
          </nav>
        ))}
      </div>
      <div className="shell border-t border-white/15 py-5 text-xs text-[#b8cbd3]">© {new Date().getFullYear()} Redvia Salud.</div>
    </footer>
  )
}
