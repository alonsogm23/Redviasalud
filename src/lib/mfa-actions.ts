"use server"

import { redirect } from "next/navigation"
import { z } from "zod"
import { idSchema, input, invalid, type FormState } from "@/lib/forms"
import { accountSession } from "@/lib/portal-session"

export type Enrollment =
  | { ok: false; message: string }
  | { ok: true; factor: string; secret: string }
  | null

export async function beginMfa(): Promise<Enrollment> {
  const { client } = await accountSession()
  const factors = await client.auth.mfa.listFactors()
  if (factors.error || factors.data.totp.length) return { ok: false, message: "Ya tienes un autenticador o no pudimos iniciar la configuración. Actualiza la página." }
  for (const factor of factors.data.all) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      const result = await client.auth.mfa.unenroll({ factorId: factor.id })
      if (result.error) return { ok: false, message: "No pudimos reiniciar la configuración." }
    }
  }
  const { data, error } = await client.auth.mfa.enroll({ factorType: "totp", issuer: "Redvia Salud", friendlyName: "Redvia Salud" })
  if (error || !data?.totp) return { ok: false, message: "No pudimos crear el autenticador. Inténtalo nuevamente." }
  return { ok: true, factor: data.id, secret: data.totp.secret }
}

export async function verifyMfa(_: FormState, data: FormData): Promise<FormState> {
  const parsed = z.object({ factor: idSchema, code: z.string().regex(/^\d{6}$/) }).safeParse(input(data))
  if (!parsed.success) return invalid("Ingresa el código de seis dígitos de tu autenticador.")
  const { client } = await accountSession()
  const { error } = await client.auth.mfa.challengeAndVerify({ factorId: parsed.data.factor, code: parsed.data.code })
  if (error) return invalid("El código no es válido o expiró. Usa el código vigente de tu aplicación.")
  redirect("/portal")
}
