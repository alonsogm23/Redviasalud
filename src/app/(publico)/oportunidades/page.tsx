import type { Metadata } from "next"
import { ArrowRight, BriefcaseBusiness, MapPin, Search } from "lucide-react"
import Link from "next/link"
import { PublicTitle } from "@/components/public-content"
import { Button } from "@/components/ui/button"
import { Field, Input, Select } from "@/components/ui/fields"
import { modalityLabel, regionLabel, regions, specialties, specialtyLabel } from "@/lib/catalog"
import { publicClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Oportunidades de colaboración" }
export const dynamic = "force-dynamic"

export default async function Opportunities({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const search = typeof params.buscar === "string" ? params.buscar.trim().slice(0, 100) : ""
  const spec = typeof params.especialidad === "string" && Object.hasOwn(specialtyLabel, params.especialidad) ? params.especialidad : ""
  const region = typeof params.region === "string" && Object.hasOwn(regionLabel, params.region) ? params.region : ""
  const client = publicClient()
  const response = await client?.rpc("published_opportunities", { p_search: search, p_specialty: spec || null, p_region: region || null })
  const results = (response?.data ?? []) as { id: string; specialty_code: string; modality: string; region: string; commune: string; summary: string }[]

  return <>
    <PublicTitle title="Oportunidades de colaboración" summary="Consulta las búsquedas publicadas por Redvia. Desde tu portal puedes revisar compatibilidad y manifestar interés." />
    <section className="shell py-10 sm:py-14">
      <form key={JSON.stringify([search, spec, region])} className="surface grid items-end gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]" action="/oportunidades">
        <Field label="Buscar"><Input name="buscar" defaultValue={search} maxLength={100} placeholder="Especialidad o comuna" /></Field>
        <Field label="Especialidad"><Select name="especialidad" choices={specialties.map(([code, label]) => [code, label])} defaultValue={spec} placeholder="Todas" /></Field>
        <Field label="Región"><Select name="region" choices={regions} defaultValue={region} placeholder="Todas" /></Field>
        <Button type="submit"><Search aria-hidden="true" /> Buscar</Button>
      </form>
      {(search || spec || region) && <Link href="/oportunidades" className="mt-3 inline-block text-sm font-bold text-accent underline">Limpiar filtros</Link>}
      {results.length ? <div className="mt-6 grid gap-4 md:grid-cols-2">
        {results.map((item) => <article key={item.id} className="surface p-6">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted"><MapPin size={16} aria-hidden="true" /> {item.commune}, {regionLabel[item.region]}</div>
          <h2 className="mt-3 text-xl font-extrabold">{specialtyLabel[item.specialty_code]}</h2>
          <p className="mt-2 text-sm font-bold text-accent">{modalityLabel[item.modality]}</p>
          <p className="mt-3 leading-7 text-muted">{item.summary}</p>
          <Button className="mt-4" asChild variant="outline"><Link href="/portal/oportunidades">Consultar en el portal <ArrowRight aria-hidden="true" /></Link></Button>
        </article>)}
      </div> : <div className="surface mt-6 grid justify-items-center gap-3 p-8 text-center sm:p-12">
        <span className="icon-tile" aria-hidden="true"><BriefcaseBusiness /></span>
        <h2 className="text-lg font-extrabold">{!client || response?.error ? "El listado aún no está disponible" : "No hay oportunidades publicadas con estos filtros"}</h2>
        <p className="max-w-[52ch] text-muted">Crea tu perfil profesional para consultar las búsquedas compatibles y gestionar invitaciones de Redvia.</p>
        <Button asChild><Link href="/registro?tipo=profesional">Crear perfil profesional <ArrowRight aria-hidden="true" /></Link></Button>
      </div>}
    </section>
  </>
}
