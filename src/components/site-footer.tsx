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
    <footer className="bg-navy text-on-dark [&_a:focus-visible]:outline-turquoise-dark">
      <div className="shell grid gap-10 py-13 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_.85fr]">
        <div className="min-w-0">
          <Brand variant="institutional" surface="dark" />
          <p className="mt-5 flex items-center gap-2 text-label text-turquoise-dark"><MapPin size={16} aria-hidden="true" /> Valparaíso, Chile</p>
        </div>
        {groups.map(({ title, links }) => (
          <nav key={title} aria-label={title} className="grid content-start gap-3">
            <h2 className="mb-1 text-label font-extrabold">{title}</h2>
            {links.map(([label, href]) => <Link key={href} href={href} className="w-fit text-label text-muted-dark hover:text-white hover:underline">{label}</Link>)}
          </nav>
        ))}
      </div>
      <div className="shell border-t border-white/15 py-5 text-caption text-muted-dark">© {new Date().getFullYear()} Redvia Salud.</div>
    </footer>
  )
}
