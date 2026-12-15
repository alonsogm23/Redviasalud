import { z } from "zod"

// Run in the deployment environment. Never print values, including validation inputs.
const origin = z.url({ protocol: /^https$/ }).refine(value => new URL(value).origin === value)
const required = z.string().trim().min(1)
const config = z.object({
  REDVIA_ENV: z.literal("production"),
  REDVIA_ADVANCED_PORTAL: z.literal("false").optional(),
  REDVIA_SITE_URL: origin,
  NEXT_PUBLIC_SUPABASE_URL: origin,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: required,
  SUPABASE_SECRET_KEY: required,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: required,
  TURNSTILE_SECRET_KEY: required,
  RESEND_API_KEY: required,
  REDVIA_MAIL_FROM: z.email(),
  REDVIA_LEADS_TO: z.email(),
  CRON_SECRET: z.string().trim().min(32),
}).refine(v => v.SUPABASE_SECRET_KEY !== v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { path: ["SUPABASE_SECRET_KEY"] })
  .refine(v => v.TURNSTILE_SECRET_KEY !== v.NEXT_PUBLIC_TURNSTILE_SITE_KEY, { path: ["TURNSTILE_SECRET_KEY"] })
  .safeParse(process.env)

if (!config.success) {
  console.error("Revisa las variables de lanzamiento:", [...new Set(config.error.issues.map(i => i.path[0]))].join(", "))
  process.exitCode = 1
} else {
  console.log("Configuración comercial presente. Falta validar los proveedores, DNS y las pruebas de recepción.")
}
