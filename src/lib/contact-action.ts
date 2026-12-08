"use server"

import { z } from "zod"
import { bounded, captchaResponse, emailAddress, input, invalid, saved, type FormState } from "@/lib/forms"
import { serviceClient } from "@/lib/supabase/server"
import { verifyTurnstile } from "@/lib/turnstile"

const contactSchema = z.object({
  name: bounded(2, 120),
  email: emailAddress,
  topic: z.enum(["center", "professional", "privacy", "other"]),
  message: bounded(10, 2400),
  privacy: z.literal("on"),
  "cf-turnstile-response": captchaResponse,
})

export async function sendContact(_: FormState, data: FormData): Promise<FormState> {
  const parsed = contactSchema.safeParse(input(data))
  if (!parsed.success) return invalid("Revisa los datos obligatorios y confirma que leíste la política de privacidad.")
  const service = serviceClient()
  if (!service || !process.env.TURNSTILE_SECRET_KEY || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    return invalid("El formulario de contacto aún no está habilitado en este entorno.")
  }
  const value = parsed.data
  if (!await verifyTurnstile(value["cf-turnstile-response"])) return invalid("No pudimos verificar el formulario. Completa la verificación y vuelve a enviarlo.")
  const { error } = await service.rpc("receive_contact", {
    p_name: value.name, p_email: value.email, p_topic: value.topic, p_message: value.message,
  })
  if (error) return invalid("No pudimos guardar tu mensaje. Inténtalo más tarde.")
  return saved("Recibimos tu mensaje. El equipo de Redvia podrá responder al correo que indicaste.")
}
