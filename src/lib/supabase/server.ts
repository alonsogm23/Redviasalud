import "server-only"
import { createServerClient } from "@supabase/ssr"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"
import { authCookieOptions, publicSupabase } from "@/lib/env"

export async function serverSupabase() {
  const config = publicSupabase()
  if (!config) return null
  const jar = await cookies()
  return createServerClient(config.url, config.key, {
    cookieOptions: authCookieOptions(),
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        try {
          values.forEach(({ name, value, options }) => jar.set(name, value, options))
        } catch {
          // The proxy persists cookie refreshes for Server Components.
        }
      },
    },
  })
}

export function publicClient() {
  const config = publicSupabase()
  return config && createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

export function serviceClient() {
  const config = publicSupabase()
  const key = process.env.SUPABASE_SECRET_KEY
  return config && key ? createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }) : null
}
