import { advancedPortal } from "@/lib/env"
import { Connections, OnlineAgenda, StaffSettings, WeeklyAvailability } from "@/components/portal/operations"
import { FinanceDetail, FinancePage } from "@/components/portal/finance"
import { notFound } from "next/navigation"
import { ProfessionalInvitations, ProfessionalOpportunities, RequestDetail, Requests } from "@/components/portal/opportunities"
import { BusinessStats, NotificationsPage } from "@/components/portal/overview"
import { CenterProfile, CenterTeam, PreferencesPage, ProfessionalProfile, readId, type Params } from "@/components/portal/profiles"
import { AgreementDetail, AgreementsPage, ProposalDetail, ProposalsPage } from "@/components/portal/proposals"
import {
  AuditPage, CenterDirectory, ContactsPage, ContentPage, CrmDetail, CrmPage,
  ProfessionalDirectory, StaffCenterDetail, StaffProfessionalDetail,
} from "@/components/portal/staff"
import { portalSession } from "@/lib/portal-session"

export default async function PortalSection({
  params, searchParams,
}: { params: Promise<{ section: string; entry?: string[] }>; searchParams: Promise<Params> }) {
  const [{ section, entry }, filters, session] = await Promise.all([params, searchParams, portalSession()])
  const { role, staff, admin } = session
  if (!advancedPortal && !["crm", "contactos", "notificaciones", "preferencias"].includes(section)) notFound()
  if (entry && entry.length > 1) notFound()
  const id = entry?.[0] ? readId(entry[0]) : null

  if (section === "propuestas") return id ? <ProposalDetail session={session} id={id} /> : <ProposalsPage session={session} params={filters} />
  if (section === "acuerdos") return id ? <AgreementDetail session={session} id={id} /> : <AgreementsPage session={session} params={filters} />
  if (section === "solicitudes" && (staff || role === "center")) return id ? <RequestDetail session={session} id={id} /> : <Requests session={session} params={filters} />
  if (section === "centros" && staff) return id ? <StaffCenterDetail session={session} id={id} /> : <CenterDirectory session={session} params={filters} />
  if (section === "profesionales" && staff) return id ? <StaffProfessionalDetail session={session} id={id} /> : <ProfessionalDirectory session={session} params={filters} />
  if (section === "crm" && staff) return id ? <CrmDetail session={session} id={id} /> : <CrmPage session={session} params={filters} />
  if (section === "finanzas" && role !== "commercial") return id ? <FinanceDetail session={session} id={id} /> : <FinancePage session={session} params={filters} />
  if (id) notFound()
  if (section === "agenda" && !staff) return <OnlineAgenda session={session} />
  if (section === "disponibilidad" && role === "professional") return <WeeklyAvailability session={session} />
  if (section === "configuracion" && staff) return <StaffSettings session={session} />
  if (section === "conexiones" && staff) return <Connections session={session} params={filters} />
  if (section === "notificaciones") return <NotificationsPage session={session} />
  if (section === "preferencias") return <PreferencesPage session={session} />
  if (section === "perfil" && role === "center") return <CenterProfile session={session} params={filters} />
  if (section === "perfil" && role === "professional") return <ProfessionalProfile session={session} />
  if (section === "equipo" && role === "center") return <CenterTeam session={session} params={filters} />
  if (section === "oportunidades" && role === "professional") return <ProfessionalOpportunities session={session} />
  if (section === "invitaciones" && role === "professional") return <ProfessionalInvitations session={session} />
  if (section === "estadisticas" && staff) return <BusinessStats session={session} />
  if (section === "contactos" && staff) return <ContactsPage session={session} params={filters} />
  if (section === "contenido" && admin) return <ContentPage session={session} params={filters} />
  if (section === "auditoria" && admin) return <AuditPage session={session} params={filters} />
  notFound()
}
