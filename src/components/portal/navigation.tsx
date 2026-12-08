"use client"

import {
  Activity, Bell, BriefcaseBusiness, Building2, ClipboardList, Files, Handshake, LayoutDashboard,
  Mail, Settings, Shield, Stethoscope, UserRound, UsersRound,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { Role } from "@/lib/portal-session"
import { cn } from "@/lib/utils"

export function PortalNavigation({ role, unread }: { role: Role; unread: number }) {
  const path = usePathname()
  const common = [
    { href: "/portal/propuestas", text: "Propuestas", icon: Handshake },
    { href: "/portal/acuerdos", text: "Acuerdos", icon: Files },
    { href: "/portal/notificaciones", text: "Notificaciones", icon: Bell, count: unread },
    { href: "/portal/preferencias", text: "Mi cuenta", icon: Settings },
  ]
  const sections = role === "professional" ? [
    { href: "/portal/perfil", text: "Perfil profesional", icon: UserRound },
    { href: "/portal/oportunidades", text: "Oportunidades", icon: BriefcaseBusiness },
    { href: "/portal/invitaciones", text: "Invitaciones", icon: Mail },
    ...common,
  ] : role === "center" ? [
    { href: "/portal/perfil", text: "Perfil institucional", icon: Building2 },
    { href: "/portal/solicitudes", text: "Solicitudes", icon: ClipboardList },
    { href: "/portal/equipo", text: "Equipo", icon: UsersRound },
    ...common,
  ] : [
    { href: "/portal/solicitudes", text: "Solicitudes", icon: ClipboardList },
    { href: "/portal/centros", text: "Centros médicos", icon: Building2 },
    { href: "/portal/profesionales", text: "Profesionales", icon: Stethoscope },
    { href: "/portal/crm", text: "CRM comercial", icon: BriefcaseBusiness },
    { href: "/portal/contactos", text: "Bandeja de contacto", icon: Mail },
    { href: "/portal/estadisticas", text: "Estadísticas", icon: Activity },
    ...common,
    ...(role === "admin" ? [{ href: "/portal/contenido", text: "Contenido web", icon: Files }, { href: "/portal/auditoria", text: "Auditoría", icon: Shield }] : []),
  ]
  return <nav aria-label="Navegación del portal" className="flex gap-1 overflow-x-auto py-1 md:grid md:content-start md:gap-1 md:overflow-visible">
    {[{ href: "/portal", text: "Resumen", icon: LayoutDashboard }, ...sections].map(({ href, text, icon: Icon, ...meta }) => {
      const current = path === href || href !== "/portal" && path.startsWith(`${href}/`)
      const count = "count" in meta ? meta.count ?? 0 : 0
      return <Link key={href} href={href} aria-current={current ? "page" : undefined} className={cn(
        "flex min-h-10 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm font-bold whitespace-nowrap hover:bg-[#edf5f1]",
        current ? "bg-[#e4f2eb] text-[#0b6559]" : "text-[#3e5663]",
      )}>
        <Icon size={17} aria-hidden="true" /> {text}
        {count > 0 && <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-white">{count > 99 ? "99+" : count}</span>}
      </Link>
    })}
  </nav>
}
