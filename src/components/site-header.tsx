"use client"

import { ArrowUpRight, Menu, X } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const navigation = [
  ["Cómo funciona", "/como-funciona"],
  ["Centros médicos", "/centros-medicos"],
  ["Profesionales", "/profesionales"],
  ["Oportunidades", "/oportunidades"],
] as const

export function SiteHeader() {
  const pathname = usePathname()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = pathname === openPath

  return (
    <header className="relative z-20 border-b border-line bg-white">
      <div className="shell flex h-[73px] items-center justify-between gap-5">
        <Brand />
        <nav className="hidden items-center gap-6 lg:flex xl:gap-8" aria-label="Navegación principal">
          {navigation.map(([label, href]) => (
            <Link
              key={href} href={href} aria-current={pathname === href ? "page" : undefined}
              className={cn("whitespace-nowrap text-sm font-bold text-ink/80 hover:text-accent", pathname === href && "text-accent")}
            >{label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <Button variant="ghost" asChild><Link href="/ingresar">Ingresar</Link></Button>
          <Button asChild><Link href="/registro">Registrarme <ArrowUpRight aria-hidden="true" /></Link></Button>
        </div>
        <Button
          type="button" className="lg:hidden" variant="outline" aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open} aria-controls="navegacion-movil" onClick={() => setOpenPath(open ? null : pathname)}
        >{open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}</Button>
      </div>
      {open && (
        <nav id="navegacion-movil" className="absolute inset-x-0 top-full border-b border-line bg-white p-5 shadow-lg lg:hidden" aria-label="Navegación móvil">
          {navigation.map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setOpenPath(null)} aria-current={pathname === href ? "page" : undefined}
              className="block rounded-lg px-3 py-3 font-bold hover:bg-mint">{label}</Link>
          ))}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <Button asChild variant="outline"><Link onClick={() => setOpenPath(null)} href="/ingresar">Ingresar</Link></Button>
            <Button asChild><Link onClick={() => setOpenPath(null)} href="/registro">Registrarme</Link></Button>
          </div>
        </nav>
      )}
    </header>
  )
}
