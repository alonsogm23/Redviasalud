"use client"

import { useActionState } from "react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/fields"
import { beginMfa, verifyMfa } from "@/lib/mfa-actions"

export function MfaCode({ factor }: { factor: string }) {
  return <ActionForm action={verifyMfa} submit="Verificar código">
    <input type="hidden" name="factor" value={factor} />
    <Field label="Código de autenticación"><Input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required /></Field>
  </ActionForm>
}

export function MfaEnroll() {
  const [enrollment, start, pending] = useActionState(beginMfa, null)
  if (enrollment?.ok) return <div className="space-y-4">
    <p className="text-sm leading-6 text-muted">Agrega una cuenta de tipo TOTP en tu aplicación autenticadora e ingresa esta clave de configuración manual:</p>
    <p className="break-all rounded-lg border border-line bg-mint p-3 font-mono text-sm" role="status">{enrollment.secret}</p>
    <MfaCode factor={enrollment.factor} />
  </div>
  return <form action={start}>
    <Button type="submit" disabled={pending}>{pending ? "Configurando…" : "Configurar autenticador"}</Button>
    {enrollment && <p role="alert" className="mt-3 text-sm text-red-800">{enrollment.message}</p>}
  </form>
}
