"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { advancedPortal, authIsConfigured, siteUrl } from "@/lib/env"
import { bounded, captchaResponse, emailAddress, input, invalid, saved, type FormState } from "@/lib/forms"
import { serverSupabase } from "@/lib/supabase/server"

const accountSchema = z.object({
  email: emailAddress,
  "cf-turnstile-response": captchaResponse,
})
const password = z.string().min(12).max(72).refine((value) => new TextEncoder().encode(value).length <= 72)
const signUpSchema = accountSchema.extend({
  password,
  display_name: bounded(2, 120),
  role: z.enum(["center", "professional"]),
  terms: z.literal("on"),
})
const unconfigured = "El acceso al portal aún no está habilitado en este entorno."

export async function registerAccount(_: FormState, data: FormData): Promise<FormState> {
  if (!advancedPortal) return invalid("El registro público está cerrado.")
  const parsed = signUpSchema.safeParse(input(data))
  if (!parsed.success) return invalid("Revisa los datos. La contraseña debe tener entre 12 y 72 caracteres compatibles.")
  if (!authIsConfigured()) return invalid(unconfigured)
  const supabase = await serverSupabase()
  const origin = siteUrl()
  if (!supabase || !origin) return invalid(unconfigured)

  const value = parsed.data
  const { error } = await supabase.auth.signUp({
    email: value.email,
    password: value.password,
    options: {
      data: { display_name: value.display_name, account_role: value.role, terms_version: "2026-12-08" },
      emailRedirectTo: `${origin}/auth/confirm`,
      captchaToken: value["cf-turnstile-response"],
    },
  })
  if (error && error.code !== "user_already_exists") return invalid("No pudimos registrar la cuenta. Revisa la verificación y vuelve a intentarlo en unos minutos.")
  return saved("Revisa tu correo. Si el registro puede completarse, recibirás un enlace de confirmación.")
}

export async function login(_: FormState, data: FormData): Promise<FormState> {
  const parsed = accountSchema.extend({ password: z.string().min(1).max(150) }).safeParse(input(data))
  if (!parsed.success) return invalid("Ingresa tu correo y contraseña.")
  if (!authIsConfigured()) return invalid(unconfigured)
  const supabase = await serverSupabase()
  if (!supabase) return invalid(unconfigured)
  const value = parsed.data
  const { data: session, error } = await supabase.auth.signInWithPassword({
    email: value.email,
    password: value.password,
    options: { captchaToken: value["cf-turnstile-response"] },
  })
  if (error) return invalid("No pudimos iniciar sesión. Revisa tus credenciales y confirma tu correo antes de volver a intentarlo.")
  if (!advancedPortal) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", session.user.id).maybeSingle()
    if (!profile || !["admin", "commercial"].includes(profile.role)) {
      await supabase.auth.signOut({ scope: "local" })
      return invalid("El acceso está reservado al equipo de Redvia.")
    }
  }
  redirect("/portal")
}

export async function resetRequest(_: FormState, data: FormData): Promise<FormState> {
  const parsed = accountSchema.safeParse(input(data))
  if (!parsed.success) return invalid("Ingresa un correo válido.")
  if (!authIsConfigured()) return invalid(unconfigured)
  const supabase = await serverSupabase()
  const origin = siteUrl()
  if (!supabase || !origin) return invalid(unconfigured)
  const value = parsed.data
  const { error } = await supabase.auth.resetPasswordForEmail(value.email, {
    redirectTo: `${origin}/auth/confirm`,
    captchaToken: value["cf-turnstile-response"],
  })
  if (error?.code === "captcha_failed") return invalid("Completa la verificación de seguridad y vuelve a intentarlo.")
  return saved("Si el correo está asociado a una cuenta, recibirás un enlace para restablecer tu contraseña.")
}

export async function confirmEmail(_: FormState, data: FormData): Promise<FormState> {
  const parsed = z.object({ token_hash: bounded(20, 200), type: z.enum(["signup", "recovery"]) }).safeParse(input(data))
  if (!parsed.success) return invalid("El enlace de confirmación es inválido.")
  if (!authIsConfigured()) return invalid(unconfigured)
  const supabase = await serverSupabase()
  if (!supabase) return invalid(unconfigured)
  if (!advancedPortal && parsed.data.type === "signup") return invalid("El registro público está cerrado.")
  const { error } = await supabase.auth.verifyOtp(parsed.data)
  if (error) return invalid("El enlace expiró o ya fue utilizado. Vuelve a ingresar o solicita un enlace de recuperación.")
  redirect(parsed.data.type === "recovery" ? "/restablecer" : "/portal")
}

export async function changePassword(_: FormState, data: FormData): Promise<FormState> {
  const parsed = z.object({ password, confirmation: z.string() }).safeParse(input(data))
  if (!parsed.success || parsed.data.password !== parsed.data.confirmation) return invalid("Las contraseñas deben coincidir y contener al menos 12 caracteres.")
  const supabase = await serverSupabase()
  if (!supabase) return invalid(unconfigured)
  const { data: session } = await supabase.auth.getUser()
  if (!session.user) return invalid("Solicita un enlace de recuperación para continuar.")
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return invalid("No pudimos actualizar la contraseña. Si el enlace expiró, solicita uno nuevo.")
  await supabase.auth.signOut({ scope: "global" })
  redirect("/ingresar")
}

export async function logout() {
  const supabase = await serverSupabase()
  await supabase?.auth.signOut({ scope: "local" })
  revalidatePath("/portal", "layout")
  redirect("/ingresar")
}
