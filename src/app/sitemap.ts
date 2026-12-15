import type { MetadataRoute } from "next"
import { pages } from "@/lib/content"
import { advancedPortal, productionDeployment, siteUrl } from "@/lib/env"

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteUrl()
  if (!productionDeployment() || !origin) return []
  return ["", "/interes/centro", "/interes/especialista", ...(advancedPortal ? ["/oportunidades"] : []), ...Object.keys(pages).map((slug) => `/${slug}`)].map((path) => ({ url: `${origin}${path || "/"}` }))
}
