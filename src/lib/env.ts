export const advancedPortal = process.env.REDVIA_ADVANCED_PORTAL === "true"

export function publicSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  return url && key ? { url, key } : null
}

export function productionDeployment() {
  return process.env.VERCEL_ENV === "production" || process.env.REDVIA_ENV === "production"
}

export function siteUrl() {
  const configured = process.env.REDVIA_SITE_URL
  if (configured) {
    const url = new URL(configured)
    if (url.protocol !== "https:" && (productionDeployment() || !["localhost", "127.0.0.1"].includes(url.hostname))) {
      throw new Error("REDVIA_SITE_URL debe usar HTTPS fuera del entorno local")
    }
    return url.origin
  }
  if (productionDeployment()) return null
  return process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"
}

export function leadIsConfigured() {
  return Boolean(publicSupabase() && siteUrl() && process.env.SUPABASE_SECRET_KEY &&
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY)
}

export function authIsConfigured() {
  return Boolean(publicSupabase() && siteUrl() && (!productionDeployment() || process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY))
}

export function authCookieOptions() {
  return {
    httpOnly: true,
    secure: productionDeployment() || siteUrl()?.startsWith("https://") === true,
    sameSite: "lax" as const,
  }
}
