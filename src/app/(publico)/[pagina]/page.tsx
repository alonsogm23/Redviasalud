import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import { AudienceActions, PublicPageBody, PublicTitle } from "@/components/public-content"
import { pages, type PageSlug } from "@/lib/content"
import { publicClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

const findPage = cache(async (slug: string) => {
  if (!Object.hasOwn(pages, slug)) notFound()
  const key = slug as PageSlug
  const client = publicClient()
  const result = await client?.from("content_pages").select("title,summary,body").eq("slug", key).eq("published", true).maybeSingle()
  return { slug: key, ...pages[key], ...result?.data }
})

export async function generateMetadata({ params }: { params: Promise<{ pagina: string }> }): Promise<Metadata> {
  const page = await findPage((await params).pagina)
  return { title: page.title, description: page.summary }
}

export default async function CorporatePage({ params }: { params: Promise<{ pagina: string }> }) {
  const page = await findPage((await params).pagina)
  return <>
    <PublicTitle title={page.title} summary={page.summary}><AudienceActions slug={page.slug} /></PublicTitle>
    <section className="shell py-10 sm:py-15"><PublicPageBody slug={page.slug} editedBody={"body" in page ? String(page.body ?? "") : undefined} /></section>
  </>
}
