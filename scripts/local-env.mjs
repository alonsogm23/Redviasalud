import { execFileSync } from "node:child_process"
import { existsSync, writeFileSync } from "node:fs"
import { join } from "node:path"

if (existsSync(".env.local")) {
  console.log(".env.local ya existe. Se conservaron sus valores.")
  process.exit(0)
}

const output = execFileSync(join(process.cwd(), "node_modules", ".bin", "supabase"), [
  "status", "--output", "json",
], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
const config = JSON.parse(output)
const api = new URL(config.API_URL)
if (api.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(api.hostname)) {
  throw new Error("Se requiere una instancia local de Supabase")
}
if (!config.PUBLISHABLE_KEY || !config.SECRET_KEY) {
  throw new Error("Supabase no entregó claves locales")
}

const lines = [
  "REDVIA_ENV=development",
  "REDVIA_SITE_URL=http://localhost:3000",
  `NEXT_PUBLIC_SUPABASE_URL=${api.origin}`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${config.PUBLISHABLE_KEY}`,
  `SUPABASE_SECRET_KEY=${config.SECRET_KEY}`,
]
writeFileSync(".env.local", lines.join("\n") + "\n", { flag: "wx", mode: 0o600 })
console.log("Configuración local creada en .env.local.")
