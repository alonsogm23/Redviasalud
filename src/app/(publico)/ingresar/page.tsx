import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ActionForm } from "@/components/action-form"
import { AuthPanel } from "@/components/auth-panel"
import { Field, Input } from "@/components/ui/fields"
import { advancedPortal } from "@/lib/env"
import { login } from "@/lib/auth-actions"
import { serverSupabase } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Ingresar al portal", robots: "noindex,nofollow" }

export default async function Login() {
  const supabase = await serverSupabase()
  const current = await supabase?.auth.getUser()
  if (supabase && current?.data.user) {
    const { data } = await supabase.from("profiles").select("role").eq("id", current.data.user.id).maybeSingle()
    if (advancedPortal || ["admin", "commercial"].includes(data?.role)) redirect("/portal")
  }
  return <AuthPanel title={advancedPortal ? "Ingresa a Redvia Salud" : "Acceso administrativo"} description={advancedPortal ? "Accede con el correo de tu cuenta de Redvia." : "Solo para el equipo de Redvia Salud."}>
    <ActionForm action={login} submit="Ingresar" captcha>
      <Field label="Correo electrónico"><Input name="email" type="email" autoComplete="email" required maxLength={254} /></Field>
      <Field label="Contraseña"><Input name="password" type="password" autoComplete="current-password" required /></Field>
      <Link className="text-sm font-bold text-accent hover:underline" href="/recuperar">Olvidé mi contraseña</Link>
    </ActionForm>
    {advancedPortal && <p className="mt-5 text-sm text-muted">¿Aún no tienes cuenta? <Link href="/registro" className="font-bold text-accent hover:underline">Regístrate</Link></p>}
  </AuthPanel>
}
