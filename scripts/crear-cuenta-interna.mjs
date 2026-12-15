import { randomBytes } from "node:crypto"
import { createClient } from "@supabase/supabase-js"
import { z } from "zod"

// Only an authorized operator with server credentials can provision a new account.
// This creates no staff privileges. A separate identity check and SQL grant are required.
const input = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ protocol: /^https$/ }),
  SUPABASE_SECRET_KEY: z.string().min(1),
  REDVIA_TEAM_EMAIL: z.email(),
  REDVIA_TEAM_NAME: z.string().trim().min(2).max(120),
  REDVIA_TEAM_TERMS_ACCEPTED: z.literal("2026-12-08"),
}).safeParse(process.env)
if (!input.success || process.argv[2] !== "--correo-verificado") {
  console.error("Revisa los datos de alta, la verificación del correo y la aceptación de términos en docs/lanzamiento-comercial.md.")
  process.exit(1)
}
const env = input.data
const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const { data, error } = await client.auth.admin.createUser({
  email: env.REDVIA_TEAM_EMAIL, password: randomBytes(36).toString("base64url") + "Aa1!", email_confirm: true,
  user_metadata: { display_name: env.REDVIA_TEAM_NAME, terms_version: env.REDVIA_TEAM_TERMS_ACCEPTED },
})
if (error || !data.user) {
  console.error("No se pudo crear la cuenta. Comprueba el proyecto, las migraciones y si ya existe ese correo.")
  process.exit(1)
}
console.log("Cuenta sin permisos internos. Verifica el UUID antes de asignar el rol:", data.user.id)
