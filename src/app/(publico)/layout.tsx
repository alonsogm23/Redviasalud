import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import "./public.css"

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className="public-site">
    <SiteHeader />
    <main id="contenido">{children}</main>
    <SiteFooter />
  </div>
}
