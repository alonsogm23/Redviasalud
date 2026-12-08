import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { ActionForm } from "@/components/action-form"
import { AuthPanel } from "@/components/auth-panel"
import { Field, Input } from "@/components/ui/fields"
import { changePassword } from "@/lib/auth-actions"
import { serverSupabase } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Restablecer contraseña", robots: "noindex,nofollow" }

export default async function Reset() {
  const supabase = await serverSupabase()
  const user = await supabase?.auth.getUser()
  if (!user?.data.user) redirect("/recuperar")
  return <AuthPanel title="Restablece tu contraseña" description="Elige una nueva contraseña para volver a ingresar al portal.">
    <ActionForm action={changePassword} submit="Actualizar contraseña">
      <Field label="Nueva contraseña"><Input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></Field>
      <Field label="Repite la contraseña"><Input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></Field>
    </ActionForm>
  </AuthPanel>
}
