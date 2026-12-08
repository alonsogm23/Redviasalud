import type { Metadata } from "next"
import Link from "next/link"
import { Building2, Stethoscope } from "lucide-react"
import { ActionForm } from "@/components/action-form"
import { AuthPanel } from "@/components/auth-panel"
import { Field, Input } from "@/components/ui/fields"
import { registerAccount } from "@/lib/auth-actions"

export const metadata: Metadata = { title: "Crear cuenta" }

export default async function Register({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams
  return <AuthPanel title="Crea tu cuenta" description="Selecciona cómo quieres participar en Redvia Salud.">
    <ActionForm action={registerAccount} submit="Crear cuenta" captcha>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-2 text-sm font-bold">Tipo de cuenta</legend>
        <label className="flex items-center gap-2 rounded-lg border border-line p-2.5 text-sm font-bold has-checked:border-[#7ab7aa] has-checked:bg-mint">
          <input type="radio" name="role" className="accent-accent" value="center" defaultChecked={tipo === "centro"} required /><Building2 size={16} aria-hidden="true" /> Centro médico
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-line p-2.5 text-sm font-bold has-checked:border-[#7ab7aa] has-checked:bg-mint">
          <input type="radio" name="role" className="accent-accent" value="professional" defaultChecked={tipo === "profesional"} required /><Stethoscope size={16} aria-hidden="true" /> Profesional
        </label>
      </fieldset>
      <Field label="Nombre y apellido"><Input name="display_name" autoComplete="name" required minLength={2} maxLength={120} /></Field>
      <Field label="Correo electrónico"><Input name="email" type="email" autoComplete="email" required maxLength={254} /></Field>
      <Field label="Contraseña" hint="Usa al menos 12 caracteres."><Input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></Field>
      <label className="flex items-start gap-2 text-sm leading-5 text-muted">
        <input name="terms" type="checkbox" className="mt-0.5 size-4 accent-accent" required />
        <span>Acepto los <Link href="/terminos" className="font-bold text-accent underline">términos de uso</Link> y leí la <Link href="/privacidad" className="font-bold text-accent underline">política de privacidad</Link>.</span>
      </label>
    </ActionForm>
    <p className="mt-5 text-sm text-muted">¿Ya tienes una cuenta? <Link className="font-bold text-accent hover:underline" href="/ingresar">Ingresa</Link></p>
  </AuthPanel>
}
