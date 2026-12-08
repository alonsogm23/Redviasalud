import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { authCookieOptions, publicSupabase } from "@/lib/env"

export async function proxy(request: NextRequest) {
  const config = publicSupabase()
  if (!config) return NextResponse.next({ request })

  let response = NextResponse.next({ request })
  const supabase = createServerClient(config.url, config.key, {
    cookieOptions: authCookieOptions(),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (values) => {
        values.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })
  await supabase.auth.getUser()
  response.headers.set("Cache-Control", "private, no-store")
  return response
}

export const config = { matcher: ["/portal/:path*", "/ingresar", "/registro", "/restablecer", "/seguridad"] }
