import "server-only"
import { advancedPortal } from "@/lib/env"
import { cache } from "react"
import { redirect } from "next/navigation"
import { serverSupabase } from "@/lib/supabase/server"

export type Role = "center" | "professional" | "admin" | "commercial"
export type Profile = {
  id: string
  role: Role
  display_name: string
  email_notifications: boolean
  created_at: string
}
export type PortalSession = Awaited<ReturnType<typeof portalSession>>

export const accountSession = cache(async () => {
  const client = await serverSupabase()
  if (!client) redirect("/ingresar")
  const { data: { user } } = await client.auth.getUser()
  if (!user || !user.email_confirmed_at) redirect("/ingresar")
  const { data: profile, error } = await client.from("profiles").select("*").eq("id", user.id).single()
  if (!profile || error) throw new Error("No se pudo consultar la cuenta")
  const role = profile.role as Role
  const staff = role === "admin" || role === "commercial"
  if (!advancedPortal && !staff) redirect("/ingresar")
  return { client, user, profile: profile as Profile, role, staff, admin: role === "admin" }
})

export const portalSession = cache(async () => {
  const session = await accountSession()
  if (session.staff) {
    const assurance = await session.client.auth.mfa.getAuthenticatorAssuranceLevel()
    if (assurance.data?.currentLevel !== "aal2") redirect("/seguridad")
  }
  return session
})

export function checked<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw new Error("No se pudo consultar la información del portal")
  return result.data
}
