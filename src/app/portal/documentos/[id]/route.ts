import { advancedPortal } from "@/lib/env"
import { idSchema } from "@/lib/forms"
import { portalSession } from "@/lib/portal-session"

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const identifier = idSchema.safeParse((await params).id)
  if (!advancedPortal || !identifier.success) return new Response("Documento no disponible", { status: 404 })
  const { client } = await portalSession()
  const { data: document, error } = await client.from("agreement_documents").select("name,object_path").eq("id", identifier.data).maybeSingle()
  if (!document || error) return new Response("Documento no disponible", { status: 404 })
  const result = await client.storage.from("agreements").download(document.object_path)
  if (!result.data || result.error) return new Response("Documento no disponible", { status: 404 })

  return new Response(result.data, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(document.name).replace(/[!'()*]/g, (char) => "%" + char.charCodeAt(0).toString(16))}`,
    },
  })
}
