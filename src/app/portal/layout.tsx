import { advancedPortal } from "@/lib/env"
import type { Metadata } from "next"
import Link from "next/link"
import { LogOut } from "lucide-react"
import { Brand } from "@/components/brand"
import { PortalNavigation } from "@/components/portal/navigation"
import { Button } from "@/components/ui/button"
import { logout } from "@/lib/auth-actions"
import { statusLabel } from "@/lib/catalog"
import { portalSession } from "@/lib/portal-session"

export const metadata: Metadata = { title: "Portal privado", robots: "noindex,nofollow" }
export const dynamic = "force-dynamic"

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { client, profile, role } = await portalSession()
  const unread = await client.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null)
  return <div className="min-h-screen bg-[#f4f8f6]">
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-[73px] max-w-[100rem] items-center justify-between gap-3 px-4 sm:px-7">
        <div className="sm:hidden"><Brand variant="symbol" /></div>
        <div className="hidden sm:block"><Brand /></div>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden text-right sm:block">
            <Link href="/portal/preferencias" className="line-clamp-1 max-w-48 text-sm font-extrabold hover:underline">{profile.display_name}</Link>
            <p className="text-xs text-muted">{statusLabel[role]}</p>
          </div>
          <form action={logout}><Button type="submit" variant="outline" aria-label="Cerrar sesión"><LogOut aria-hidden="true" /><span className="hidden sm:inline">Salir</span></Button></form>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-[100rem] md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="min-w-0 border-b border-line bg-white px-3 py-2 md:min-h-[calc(100vh-73px)] md:border-r md:border-b-0 md:px-4 md:py-6">
        <PortalNavigation advanced={advancedPortal} role={role} unread={unread.count ?? 0} />
      </aside>
      <main id="contenido" className="min-w-0 px-4 py-6 sm:px-7 md:py-9 lg:px-11">{children}</main>
    </div>
  </div>
}
