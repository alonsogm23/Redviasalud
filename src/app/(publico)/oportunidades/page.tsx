import type { Metadata } from "next"
import { BriefcaseBusiness, MapPin, Search } from "lucide-react"
import Link from "next/link"
import { MarketingLink, PublicTitle, TextLink } from "@/components/marketing"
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
    <PublicTitle tone="dark" title="Oportunidades de colaboración" summary="Explora las búsquedas de centros médicos. En las de telemedicina puedes atender desde otra región. Revisa la modalidad de cada oportunidad y manifiesta tu interés desde el portal." />
    <section className="shell opportunities-content" aria-label="Búsqueda de oportunidades">
      <form key={JSON.stringify([search, spec, region])} className="opportunity-filters" action="/oportunidades">
        <Field label="Buscar"><Input name="buscar" defaultValue={search} maxLength={100} placeholder="Especialidad o comuna" /></Field>
        <Field label="Especialidad"><Select name="especialidad" choices={specialties.map(([code, label]) => [code, label])} defaultValue={spec} placeholder="Todas" /></Field>
        <Field label="Región"><Select name="region" choices={regions} defaultValue={region} placeholder="Todas" /></Field>
        <Button type="submit"><Search aria-hidden="true" /> Buscar</Button>
      </form>
      {(search || spec || region) && <Link href="/oportunidades" className="opportunity-clear">Limpiar filtros</Link>}
      {results.length ? <div className="opportunity-results">
        {results.map((item) => <article key={item.id}>
          <div className="opportunity-place"><MapPin size={16} aria-hidden="true" /> {item.commune}, {regionLabel[item.region]}</div>
          <h2>{specialtyLabel[item.specialty_code]}</h2>
          <p className="opportunity-mode">{modalityLabel[item.modality]}</p>
          <p>{item.summary}</p>
          <TextLink href="/portal/oportunidades">Consultar en el portal</TextLink>
        </article>)}
      </div> : <div className="opportunity-empty">
        <div className="opportunity-empty-graphic" aria-hidden="true"><BriefcaseBusiness size={30} /></div>
        <div>
          <h2>{!client || response?.error ? "El listado aún no está disponible" : "No hay oportunidades publicadas con estos filtros"}</h2>
          <p>Crea tu perfil profesional para consultar las búsquedas compatibles y gestionar invitaciones de Redvia.</p>
          <MarketingLink href="/registro?tipo=profesional">Crear perfil profesional</MarketingLink>
        </div>
      </div>}
    </section>
  </>
}
