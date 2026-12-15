import type { Metadata } from "next"
import { advancedPortal } from "@/lib/env"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import "./public.css"

export const metadata: Metadata = {
  title: { absolute: "Redvia Salud | Especialistas por telemedicina para centros médicos", template: "%s | Redvia Salud" },
  description: "Amplía la oferta de tu centro médico con especialistas que atienden online desde otras regiones de Chile. Redvia coordina las colaboraciones por telemedicina, comenzando en Valparaíso.",
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className="public-site">
    <SiteHeader advanced={advancedPortal} />
    <main id="contenido">{children}</main>
    <SiteFooter />
  </div>
}
