"use server"

import { revalidatePath } from "next/cache"
import { parse } from "csv-parse/sync"
import { readSheet } from "read-excel-file/node"
import { fromBuffer } from "yauzl"
import { z } from "zod"
import { bounded, emailAddress, input, invalid, saved, type FormState } from "@/lib/forms"
import { priorities, regions, specialties } from "@/lib/catalog"
import { portalSession } from "@/lib/portal-session"

function choice(value: unknown, choices: readonly (readonly string[])[]) {
  if (!value) return null
  const normalized = String(value).trim().toLowerCase()
  return choices.find(([code, name]) => [code.toLowerCase(), name.toLowerCase()].includes(normalized))?.[0] ?? value
}

const rowSchema = z.object({
  kind: z.enum(["center", "professional"]), name: bounded(2, 140), email: z.string().trim().pipe(emailAddress),
  region: z.preprocess(value => choice(value, regions), z.enum(regions.map(([code]) => code)).nullable()),
  specialty: z.preprocess(value => choice(value, specialties), z.enum(specialties.map(([code]) => code)).nullable()),
  priority: z.preprocess(value => choice(value, priorities), z.enum(priorities.map(([code]) => code)).nullable()),
  source: bounded(2, 160), obtained_on: z.iso.date(),
})
type Row = z.infer<typeof rowSchema>
const columns = ["tipo", "nombre", "correo", "fuente", "fecha"]
const types: Record<string, Row["kind"]> = { centro: "center", especialista: "professional", profesional: "professional" }

async function persist(session: Awaited<ReturnType<typeof portalSession>>, rows: Row[]) {
  const { data, error } = await session.client.rpc("import_commercial_contacts", { p_rows: rows })
  if (error) return invalid("No se guardó el lote. Revisa las fechas de obtención y los permisos de tu cuenta.")
  revalidatePath("/portal", "layout")
  return saved("Fichas creadas: " + data.added + ". Contactos que ya estaban en el CRM: " + data.duplicates + ".")
}

export async function createProspect(_: FormState, data: FormData) {
  const session = await portalSession()
  if (!session.staff) return invalid("Se requiere acceso al CRM.")
  const row = rowSchema.safeParse(input(data))
  return row.success ? persist(session, [row.data]) : invalid("Revisa el nombre, correo, origen y fecha del contacto.")
}

// Bound both decompression and worksheet dimensions before the spreadsheet parser allocates its cell grid.
async function inspectWorkbook(buffer: Buffer) {
  await new Promise<void>((resolve, reject) => {
    fromBuffer(buffer, { lazyEntries: true }, (error, zip) => {
      if (error || !zip) return reject(new Error("Libro inválido"))
      let expanded = 0
      function fail() { zip.close(); reject(new Error("Libro fuera de los límites")) }
      zip.on("error", fail)
      zip.on("end", resolve)
      if (zip.entryCount > 150) return fail()
      zip.on("entry", entry => {
        expanded += entry.uncompressedSize
        if (expanded > 8 * 1024 * 1024) return fail()
        if (!/^xl\/worksheets\/[^/]+\.xml$/i.test(entry.fileName)) return zip.readEntry()
        zip.openReadStream(entry, (err, stream) => {
          if (err || !stream) return fail()
          const parts: Buffer[] = []
          stream.on("data", chunk => parts.push(chunk)).on("error", fail).on("end", () => {
            const xml = Buffer.concat(parts).toString("utf8")
            for (const cell of xml.matchAll(/\b(?:r|ref)\s*=\s*["']([^"']+)["']/g)) {
              if (cell[1].split(":").some(ref => !/^(?:[A-H])?[1-9]\d{0,2}$/i.test(ref) || Number(ref.replace(/^[a-z]+/i, "")) > 501)) return fail()
            }
            zip.readEntry()
          })
        })
      })
      zip.readEntry()
    })
  })
}

export async function importProspects(_: FormState, data: FormData) {
  const session = await portalSession()
  if (!session.staff) return invalid("Se requiere acceso al CRM.")
  const file = data.get("file")
  if (!(file instanceof File) || !/\.(csv|xlsx)$/i.test(file.name) || !file.size || file.size > 1048576) return invalid("Selecciona un CSV o XLSX de hasta 1 MiB.")
  let table: unknown[][]
  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    if (/\.xlsx$/i.test(file.name)) {
      await inspectWorkbook(buffer)
      table = await readSheet(buffer, 1)
    } else {
      const content = new TextDecoder("utf-8", { fatal: true }).decode(buffer)
      table = parse(content, { bom: true, delimiter: content.split(/\r?\n/, 1)[0].includes(";") ? ";" : ",", trim: true, skip_empty_lines: true, max_record_size: 2048 })
    }
  } catch { return invalid("No se pudo leer el archivo. Usa una hoja con cinco a ocho columnas y hasta 500 contactos o un CSV UTF-8.") }
  const headers = table.shift()?.map(value => String(value).trim().toLowerCase()) ?? []
  const allowed = [...columns, "region", "especialidad", "prioridad"]
  if (new Set(headers).size !== headers.length || headers.some(key => !allowed.includes(key)) || !columns.every(key => headers.includes(key)) || !table.length || table.length > 500) return invalid("El archivo requiere las columnas tipo, nombre, correo, fuente y fecha, con entre 1 y 500 contactos.")
  const rows: Row[] = []
  for (const [index, cells] of table.entries()) {
    const fields = Object.fromEntries(headers.map((key, idx) => [key, cells[idx] instanceof Date ? cells[idx].toISOString().slice(0, 10) : String(cells[idx] ?? "").trim()]))
    const row = rowSchema.safeParse({ kind: types[fields.tipo.toLowerCase()], name: fields.nombre, email: fields.correo,
      source: fields.fuente, obtained_on: fields.fecha, region: fields.region, specialty: fields.especialidad, priority: fields.prioridad })
    if (!row.success) return invalid("Revisa los datos de la fila " + (index + 2) + ". Ninguna fila fue importada.")
    rows.push(row.data)
  }
  return persist(session, rows)
}

