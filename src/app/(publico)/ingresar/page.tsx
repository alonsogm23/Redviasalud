import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ActionForm } from "@/components/action-form"
import { AuthPanel } from "@/components/auth-panel"
import { Field, Input } from "@/components/ui/fields"
import { login } from "@/lib/auth-actions"
import { serverSupabase } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Ingresar al portal" }

export default async function Login() {
  const supabase = await serverSupabase()
  const current = await supabase?.auth.getUser()
  if (current?.data.user) redirect("/portal")
  return <AuthPanel title="Ingresa a Redvia Salud" description="Accede con el correo de tu cuenta de Redvia.">
    <ActionForm action={login} submit="Ingresar" captcha>
      <Field label="Correo electrónico"><Input name="email" type="email" autoComplete="email" required maxLength={254} /></Field>
      <Field label="Contraseña"><Input name="password" type="password" autoComplete="current-password" required /></Field>
      <Link className="text-sm font-bold text-accent hover:underline" href="/recuperar">Olvidé mi contraseña</Link>
    </ActionForm>
    <p className="mt-5 text-sm text-muted">¿Aún no tienes cuenta? <Link href="/registro" className="font-bold text-accent hover:underline">Regístrate</Link></p>
  </AuthPanel>
}
