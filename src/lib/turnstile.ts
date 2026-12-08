import "server-only"
import { siteUrl } from "@/lib/env"

export async function verifyTurnstile(token: string | undefined) {
  const secret = process.env.TURNSTILE_SECRET_KEY
  const origin = siteUrl()
  if (!token || !secret || !origin) return false
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    })
    if (!response.ok) return false
    const result = await response.json() as { success?: boolean; hostname?: string }
    return result.success === true && result.hostname === new URL(origin).hostname
  } catch {
    return false
  }
}
