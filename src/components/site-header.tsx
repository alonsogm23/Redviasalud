"use client"

import { ArrowUpRight, Menu, X } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useRef, useState } from "react"
import { Brand } from "@/components/brand"

const navigation = [
  ["Cómo funciona", "/como-funciona"],
  ["Centros médicos", "/centros-medicos"],
  ["Profesionales", "/profesionales"],
  ["Oportunidades", "/oportunidades"],
] as const

export function SiteHeader() {
  const pathname = usePathname()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const open = pathname === openPath

  return <header className="marketing-header" onKeyDown={(event) => {
    if (event.key === "Escape" && open) {
      setOpenPath(null)
      trigger.current?.focus()
    }
  }}>
    <div className="shell marketing-header-inner">
      <Brand />
      <nav className="marketing-navigation" aria-label="Navegación principal">
        {navigation.map(([label, href]) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      <div className="marketing-header-actions">
        <Link href="/ingresar" className="marketing-login">Ingresar</Link>
        <Link href="/registro" className="marketing-button marketing-button--primary marketing-button--small">Registrarme <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>
      <button
        ref={trigger}
        type="button" className="marketing-menu-button" aria-label={open ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={open} aria-controls="navegacion-movil" onClick={() => setOpenPath(open ? null : pathname)}
      >{open ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}</button>
    </div>
    <nav id="navegacion-movil" className="marketing-mobile-nav" aria-label="Navegación móvil" hidden={!open}>
      <div className="shell">
        {navigation.map(([label, href]) => (
          <Link key={href} href={href} onClick={() => setOpenPath(null)} aria-current={pathname === href ? "page" : undefined}
            className="marketing-mobile-link">{label}<ArrowUpRight size={17} aria-hidden="true" /></Link>
        ))}
        <div className="marketing-mobile-actions">
          <Link onClick={() => setOpenPath(null)} href="/ingresar" className="marketing-button marketing-button--outline marketing-button--small">Ingresar</Link>
          <Link onClick={() => setOpenPath(null)} href="/registro" className="marketing-button marketing-button--primary marketing-button--small">Registrarme</Link>
        </div>
      </div>
    </nav>
  </header>
}
