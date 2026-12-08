import type { Metadata } from "next"
import { ActionForm } from "@/components/action-form"
import { AuthPanel } from "@/components/auth-panel"
import { Field, Input } from "@/components/ui/fields"
import { resetRequest } from "@/lib/auth-actions"

export const metadata: Metadata = { title: "Recuperar acceso" }

export default function Recover() {
  return <AuthPanel title="Recupera tu acceso" description="Indica el correo asociado a tu cuenta para solicitar un enlace.">
    <ActionForm action={resetRequest} submit="Solicitar enlace" captcha>
      <Field label="Correo electrónico"><Input name="email" type="email" autoComplete="email" required maxLength={254} /></Field>
    </ActionForm>
  </AuthPanel>
}
