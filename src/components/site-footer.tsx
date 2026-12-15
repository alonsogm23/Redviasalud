import { MapPin } from "lucide-react"
import Link from "next/link"
import { advancedPortal } from "@/lib/env"
import { Brand } from "@/components/brand"

const groups = [
  { title: "Plataforma", links: [["Cómo funciona", "/como-funciona"], ["Centros médicos", "/centros-medicos"], ["Profesionales", "/profesionales"], ["Especialidades", "/especialidades"], ...(advancedPortal ? [["Oportunidades", "/oportunidades"]] : [])] },
  { title: "Redvia Salud", links: [["Nosotros", "/nosotros"], ["Preguntas frecuentes", "/preguntas-frecuentes"], ["Contacto", "/contacto"]] },
  { title: "Información legal", links: [["Privacidad", "/privacidad"], ["Términos de uso", "/terminos"]] },
]

export function SiteFooter() {
  return (
    <footer className="marketing-footer">
      <div className="shell marketing-footer-grid">
        <div className="min-w-0">
          <Brand variant="institutional" surface="dark" />
          <p className="marketing-footer-location"><MapPin size={16} aria-hidden="true" /> Valparaíso, Chile</p>
        </div>
        {groups.map(({ title, links }) => (
          <nav key={title} aria-label={title} className="grid content-start gap-3">
            <h2 className="mb-1 text-label font-extrabold">{title}</h2>
            {links.map(([label, href]) => <Link key={href} href={href} className="w-fit text-label text-muted-dark hover:text-white hover:underline">{label}</Link>)}
          </nav>
        ))}
      </div>
      <div className="shell marketing-footer-bottom">© {new Date().getFullYear()} Redvia Salud.</div>
    </footer>
  )
}
