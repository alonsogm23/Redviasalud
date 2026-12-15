"use server"

import { z } from "zod"
import { leadIsConfigured } from "@/lib/env"
import { regions, specialties } from "@/lib/catalog"
import { bounded, emailAddress, invalid, saved, type FormState } from "@/lib/forms"
import { serviceClient } from "@/lib/supabase/server"
import { verifyTurnstile } from "@/lib/turnstile"

const phone = z.string().trim().max(32).regex(/^[+\d().\s-]+$/).transform(value => {
  const clean = value.replace(/[\s().-]/g, "")
  if (/^\d{9}$/.test(clean)) return "+56" + clean
  if (/^56\d{9}$/.test(clean)) return "+" + clean
  return clean
}).pipe(z.string().regex(/^\+[1-9]\d{7,14}$/))
const intake = z.object({
  region: z.enum(regions.map(([code]) => code)),
  name: bounded(2, 140), person: bounded(2, 140), location: bounded(2, 100),
  email: z.string().trim().pipe(emailAddress), phone,
  specialties: z.array(z.enum(specialties.map(([code]) => code))).min(1).max(specialties.length),
  privacy: z.literal("on"), availability: bounded(2, 160).nullable(),
})

export async function captureInterest(kind: "center" | "professional", _: FormState, data: FormData): Promise<FormState> {
  const success = "Recibimos tu interés. El equipo de Redvia revisará tus datos y se pondrá en contacto contigo."
  if (data.get("website")) return invalid("No pudimos verificar el formulario.")
  const center = kind === "center"
  const parsed = intake.safeParse({
    region: data.get("region"), name: data.get("name"), person: data.get(center ? "person" : "name"), location: data.get("location"),
    email: data.get("email"), phone: data.get("phone"), privacy: data.get("privacy"),
    specialties: [...new Set(data.getAll("specialties"))], availability: center ? null : data.get("availability"),
  })
  if (!parsed.success || (!center && parsed.data.specialties.length !== 1)) return invalid("Revisa los datos, el formato del teléfono y la autorización de contacto.")
  const service = serviceClient()
  if (!service || !leadIsConfigured()) return invalid("La recepción de solicitudes aún no está habilitada en este entorno.")
  const token = data.get("cf-turnstile-response")
  if (typeof token !== "string" || token.length > 2048 || !await verifyTurnstile(token)) return invalid("Completa la verificación de seguridad y vuelve a enviar el formulario.")
  const v = parsed.data
  const { error } = await service.rpc("capture_web_interest", {
    p_region: v.region, p_kind: kind, p_name: v.name, p_person: v.person, p_location: v.location,
    p_email: v.email, p_phone: v.phone, p_specialties: v.specialties, p_availability: v.availability, p_consent: true,
  })
  if (error) return invalid(error.message === "INTAKE_LIMIT" ? "Has enviado varias solicitudes. Vuelve a intentarlo más tarde." : "No se pudo guardar la solicitud. Tus datos siguen en el formulario para volver a intentarlo.")
  return saved(success)
}

