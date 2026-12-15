import type { MetadataRoute } from "next"
import { productionDeployment, siteUrl } from "@/lib/env"

export default function robots(): MetadataRoute.Robots {
  const origin = siteUrl()
  if (!productionDeployment() || !origin) return { rules: { userAgent: "*", disallow: "/" } }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/ingresar", "/registro", "/recuperar", "/portal", "/auth", "/api", "/seguridad", "/restablecer"] },
    sitemap: `${origin}/sitemap.xml`,
  }
}
