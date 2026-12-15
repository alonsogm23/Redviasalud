"use client"

import {
  CalendarDays, Network, Wallet, Menu, Bell, BriefcaseBusiness, Building2, ClipboardList, Files, Handshake, LayoutDashboard,
  Mail, Settings, Stethoscope, UserRound, UsersRound,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { Role } from "@/lib/portal-session"
import { cn } from "@/lib/utils"

export function PortalNavigation({ role, unread, advanced }: { role: Role; unread: number; advanced: boolean }) {
  const path = usePathname()
  const common = [
    { href: "/portal/propuestas", text: "Propuestas", icon: Handshake },
    { href: "/portal/acuerdos", text: "Acuerdos", icon: Files },
    { href: "/portal/agenda", text: "Bloques acordados", icon: CalendarDays },
    { href: "/portal/finanzas", text: "Liquidaciones", icon: Wallet },
    { href: "/portal/notificaciones", text: "Notificaciones", icon: Bell, count: unread },
    { href: "/portal/preferencias", text: "Mi cuenta", icon: Settings },
  ]
  const sections = !advanced ? [
    { href: "/portal/crm", text: "Directorio comercial", icon: BriefcaseBusiness },
    { href: "/portal/contactos", text: "Mensajes de contacto", icon: Mail },
    { href: "/portal/notificaciones", text: "Notificaciones", icon: Bell, count: unread },
    { href: "/portal/preferencias", text: "Mi cuenta", icon: Settings },
  ] : role === "professional" ? [
    { href: "/portal/perfil", text: "Perfil profesional", icon: UserRound },
    { href: "/portal/disponibilidad", text: "Disponibilidad", icon: CalendarDays },
    { href: "/portal/oportunidades", text: "Oportunidades", icon: BriefcaseBusiness },
    { href: "/portal/invitaciones", text: "Invitaciones", icon: Mail },
    ...common,
  ] : role === "center" ? [
    { href: "/portal/perfil", text: "Perfil institucional", icon: Building2 },
    { href: "/portal/solicitudes", text: "Solicitudes", icon: ClipboardList },
    { href: "/portal/equipo", text: "Equipo", icon: UsersRound },
    ...common,
  ] : [
    { href: "/portal/centros", text: "Centros médicos", icon: Building2 },
    { href: "/portal/profesionales", text: "Especialistas", icon: Stethoscope },
    { href: "/portal/solicitudes", text: "Solicitudes", icon: ClipboardList },
    { href: "/portal/conexiones", text: "Conexiones y coincidencias", icon: Network },
    { href: "/portal/propuestas", text: "Propuestas", icon: Handshake },
    { href: "/portal/acuerdos", text: "Acuerdos", icon: Files },
    { href: "/portal/crm", text: "CRM comercial", icon: BriefcaseBusiness },
    ...(role === "admin" ? [{ href: "/portal/finanzas", text: "Finanzas", icon: Wallet }] : []),
    { href: "/portal/notificaciones", text: "Notificaciones", icon: Bell, count: unread },
    { href: "/portal/configuracion", text: "Configuración", icon: Settings },
  ]
  const links = <nav aria-label="Navegación del portal" className="grid content-start gap-1">
    {[{ href: "/portal", text: "Resumen", icon: LayoutDashboard }, ...sections].map(({ href, text, icon: Icon, ...meta }) => {
      const current = path === href || href !== "/portal" && path.startsWith(`${href}/`)
      const count = "count" in meta ? meta.count ?? 0 : 0
      return <Link key={href} href={href} aria-current={current ? "page" : undefined} className={cn(
        "flex min-h-10 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm font-bold leading-tight hover:bg-[#edf5f1]",
        current ? "bg-[#e4f2eb] text-[#0b6559]" : "text-[#3e5663]",
      )}>
        <Icon size={17} aria-hidden="true" /> {text}
        {count > 0 && <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-white">{count > 99 ? "99+" : count}</span>}
      </Link>
    })}
  </nav>
  return <><div className="hidden md:block">{links}</div>
    <details key={path} className="md:hidden"><summary className="flex min-h-11 cursor-pointer items-center gap-2 px-2 text-sm font-bold"><Menu size={18} aria-hidden="true" /> Menú del portal</summary>{links}</details></>
}
