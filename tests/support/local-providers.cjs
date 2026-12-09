/* Imported only by Playwright's local Next server. Mail stays inside the Supabase Mailpit container. */
const db = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
if (process.env.REDVIA_TEST_SUPABASE !== "1" || process.env.REDVIA_ENV !== "development" || !["localhost","127.0.0.1"].includes(db.hostname) || db.protocol !== "http:") {
  throw new Error("Los proveedores de prueba requieren Supabase local")
}
const upstream = globalThis.fetch
const deliveries = new Map()
globalThis.fetch = async function localProviderFetch(input, init) {
  const requestUrl = typeof input === "string" ? input : input.url || input.href
  if (requestUrl === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
    const req = new Request(input, init)
    const form = await req.formData()
    return Response.json({success: form.get("response") === "synthetic-widget-token" && form.get("secret") === "synthetic-widget-secret", hostname: "localhost"})
  }
  if (requestUrl === "https://api.resend.com/emails") {
    const req = new Request(input, init)
    if (req.headers.get("authorization") !== "Bearer synthetic-mail-key") return new Response(null,{status:403})
    const id = req.headers.get("idempotency-key")
    if (!id) return new Response(null,{status:400})
    if (deliveries.has(id)) return Response.json({id})
    const message = await req.json()
    const result = await upstream("http://127.0.0.1:54324/api/v1/send",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({ From:{Email:message.from},To:message.to.map(Email=>({Email})),Subject:message.subject,Text:message.text })})
    if (result.ok) deliveries.set(id,true)
    return result
  }
  return upstream(input, init)
}

