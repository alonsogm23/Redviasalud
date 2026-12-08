import { Overview } from "@/components/portal/overview"
import { portalSession } from "@/lib/portal-session"

export default async function PortalHome() {
  return <Overview session={await portalSession()} />
}
