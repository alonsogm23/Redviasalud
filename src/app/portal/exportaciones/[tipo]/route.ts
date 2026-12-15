import { advancedPortal } from "@/lib/env"
import { idSchema } from "@/lib/forms"
import { portalSession } from "@/lib/portal-session"

export const dynamic = "force-dynamic"
const columns = {
  crm: ["nombre","tipo","relacion","correo","telefono","ubicacion","fuente","fecha","etapa","proxima_accion","seguimiento","region","especialidades","prioridad","arancel","porcentaje"],
  finanzas: ["mes","centro","especialista","consultas","arancel","total","importe_centro","importe_especialista","importe_redvia","cobrado","estado"],
}
function cell(value: unknown) {
  let text = String(value ?? "")
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
export async function GET(request: Request, { params }: { params: Promise<{tipo:string}> }) {
  const { tipo } = await params
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" }
  if (tipo !== "crm" && (!advancedPortal || tipo !== "finanzas")) return new Response(null, {status:404,headers})
  const session = await portalSession()
  if (!session.admin) return new Response(null, {status:403,headers})
  const query = new URL(request.url).searchParams
  const month = query.get("mes")
  const center = query.get("centro") || null
  const professional = query.get("profesional") || null
  if ((month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) || [center,professional].some(id => id && !idSchema.safeParse(id).success))
    return new Response("Filtro inválido.", {status:400,headers})
  const { data, error } = tipo === "crm"
    ? await session.client.rpc("export_commercial_contacts", {
      p_stage: query.get("estado") || null, p_relationship: query.get("vinculo") || null,
      p_search: (query.get("buscar") ?? "").trim().slice(0,100), p_kind: query.get("tipo") || null,
      p_region: query.get("region") || null, p_specialty: query.get("especialidad") || null, p_priority: query.get("prioridad") || null,
    })
    : await session.client.rpc("export_business_data", { p_kind: tipo, p_month: month ? month + "-01" : null, p_center: center, p_professional: professional })
  if (error) return new Response(error.message === "EXPORT_LIMIT" ? "Acota los filtros a 5.000 filas." : "No se pudo exportar la selección.", {status:422,headers})
  const keys = columns[tipo]
  const rows = (data as Record<string,unknown>[]).map(row => keys.map(k => cell(row[k])).join(";"))
  return new Response("\ufeff" + [keys.join(";"), ...rows].join("\r\n"), {headers:{...headers,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="redvia-' + tipo + '.csv"'}})
}

