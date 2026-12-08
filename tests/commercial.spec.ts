import { createHmac } from "node:crypto"
import { expect, test, type Page } from "@playwright/test"
import { createClient } from "@supabase/supabase-js"

const localTest = process.env.REDVIA_TEST_SUPABASE === "1"
const password = "PruebasRedvia-Local241!"

test.describe("Flujo comercial con Supabase local", () => {
  test.skip(!localTest, "Para la integración, inicia Supabase local y ejecuta npm run test:local.")

  function localService() {
    const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://invalid.local")
    const key = process.env.SUPABASE_SECRET_KEY
    if (url.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(url.hostname) || !key || process.env.REDVIA_ENV !== "development") {
      throw new Error("Estas pruebas requieren Supabase local y REDVIA_ENV=development.")
    }
    return createClient(url.origin, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
  }

  async function signIn(page: Page, email: string) {
    await page.goto("/ingresar")
    await page.getByLabel("Correo electrónico", { exact: true }).fill(email)
    await page.getByLabel("Contraseña", { exact: true }).fill(password)
    await page.getByRole("button", { name: "Ingresar", exact: true }).click()
  }

  async function mailLink(email: string, type: "signup" | "recovery") {
    let confirmation = ""
    await expect.poll(async () => {
      const response = await fetch("http://127.0.0.1:54324/api/v1/messages")
      const body = await response.json() as { messages: { ID: string; To: { Address: string }[] }[] }
      for (const message of body.messages.filter((item) => item.To.some(({ Address }) => Address === email))) {
        const retrieved = await fetch(`http://127.0.0.1:54324/api/v1/message/${message.ID}`)
        const detail = await retrieved.json() as { HTML: string }
        const candidate = detail.HTML.match(/http:\/\/localhost:3000\/auth\/confirm\?[^" ]+/)?.[0].replaceAll("&amp;", "&")
        if (candidate && new URL(candidate).searchParams.get("type") === type) {
          confirmation = candidate
          break
        }
      }
      return Boolean(confirmation)
    }, { timeout: 15_000 }).toBe(true)
    return confirmation
  }

  function fixturePdf() {
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> >>",
    ]
    let content = "%PDF-1.4\n"
    const xref = ["0000000000 65535 f \n"]
    for (const [index, object] of objects.entries()) {
      xref.push(`${String(content.length).padStart(10, "0")} 00000 n \n`)
      content += `${index + 1} 0 obj\n${object}\nendobj\n`
    }
    const offset = content.length
    return Buffer.from(`${content}xref\n0 ${xref.length}\n${xref.join("")}trailer\n<< /Size ${xref.length} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`)
  }

  function otp(secret: string) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
    const bits = [...secret.toUpperCase()].map((char) => alphabet.indexOf(char).toString(2).padStart(5, "0")).join("")
    const digestKey = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)))
    const counter = Buffer.alloc(8)
    counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)))
    const digest = createHmac("sha1", digestKey).update(counter).digest()
    const offset = digest[digest.length - 1] & 15
    return ((digest.readUInt32BE(offset) & 0x7fff_ffff) % 1_000_000).toString().padStart(6, "0")
  }

  test("registro, confirmación real por correo y sesión", async ({ page }) => {
    test.setTimeout(60_000)
    localService()
    const email = `registro-${crypto.randomUUID()}@example.com`
    await page.goto("/registro?tipo=profesional")
    await page.getByLabel("Nombre y apellido").fill("Profesional Registro")
    await page.getByLabel("Correo electrónico", { exact: true }).fill(email)
    await page.getByLabel("Contraseña", { exact: false }).fill(password)
    await page.getByRole("checkbox", { name: /Acepto los términos/ }).check()
    await page.getByRole("button", { name: "Crear cuenta", exact: true }).click()
    await expect(page.getByRole("status")).toContainText("Revisa tu correo")

    await page.goto(await mailLink(email, "signup"))
    await page.getByRole("button", { name: "Confirmar y continuar" }).click()
    await expect(page).toHaveURL(/\/portal$/)
    await expect(page.getByRole("heading", { name: "Hola, Profesional" })).toBeVisible()
    await page.getByRole("button", { name: "Cerrar sesión" }).click()
    await expect(page).toHaveURL(/\/ingresar$/)
    await signIn(page, email)
    await expect(page).toHaveURL(/\/portal$/)
  })

  test("recuperación de acceso y actualización de contraseña", async ({ page }) => {
    test.setTimeout(60_000)
    const email = `recuperar-${crypto.randomUUID()}@example.com`
    const { error } = await localService().auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: {
        account_role: "professional", display_name: "Profesional Recuperación", terms_version: "2026-12-08",
      },
    })
    expect(error?.message).toBeUndefined()
    await page.goto("/recuperar")
    await page.getByLabel("Correo electrónico", { exact: true }).fill(email)
    await page.getByRole("button", { name: "Solicitar enlace" }).click()
    await expect(page.getByRole("status")).toContainText("recibirás un enlace")
    await page.goto(await mailLink(email, "recovery"))
    await page.getByRole("button", { name: "Confirmar y continuar" }).click()
    await expect(page).toHaveURL(/\/restablecer$/)
    const recovered = "NuevaClaveLocalRedvia-680!"
    await page.getByLabel("Nueva contraseña", { exact: false }).fill(recovered)
    await page.getByLabel("Repite la contraseña", { exact: true }).fill(recovered)
    await page.getByRole("button", { name: "Actualizar contraseña" }).click()
    await expect(page).toHaveURL(/\/ingresar$/)
    await page.getByLabel("Correo electrónico", { exact: true }).fill(email)
    await page.getByLabel("Contraseña", { exact: true }).fill(recovered)
    await page.getByRole("button", { name: "Ingresar", exact: true }).click()
    await expect(page).toHaveURL(/\/portal$/)
  })

  test("solicitud, verificación, consentimiento, negociación y acuerdo con PDF privado", async ({ browser }) => {
    test.setTimeout(180_000)
    const service = localService()
    const tag = crypto.randomUUID().slice(0, 7)
    const centerName = `Centro de pruebas ${tag}`
    const proName = `Especialista de pruebas ${tag}`

    async function createAccount(kind: "center" | "professional" | "admin", display_name: string) {
      const email = `${kind}-${tag}@example.com`
      const created = await service.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: {
          account_role: kind, display_name, terms_version: "2026-12-08",
        },
      })
      expect(created.error?.message).toBeUndefined()
      const id = created.data.user?.id
      expect(id).toBeTruthy()
      if (kind === "admin") {
        const updated = await service.from("profiles").update({ role: "admin" }).eq("id", id).select("id").single()
        expect(updated.error?.message).toBeUndefined()
      }
      return { email, id: id! }
    }

    const [centerAccount, proAccount, adminAccount] = await Promise.all([
      createAccount("center", centerName), createAccount("professional", proName), createAccount("admin", "Administración Pruebas"),
    ])
    const centerContext = await browser.newContext({ baseURL: "http://localhost:3000" })
    const professionalContext = await browser.newContext({ baseURL: "http://localhost:3000" })
    const adminContext = await browser.newContext({ baseURL: "http://localhost:3000" })
    const center = await centerContext.newPage()
    const professional = await professionalContext.newPage()
    const admin = await adminContext.newPage()

    await Promise.all([signIn(center, centerAccount.email), signIn(professional, proAccount.email), signIn(admin, adminAccount.email)])
    await expect(admin).toHaveURL(/\/seguridad$/)
    await admin.getByRole("button", { name: "Configurar autenticador" }).click()
    const setup = admin.getByRole("status")
    await expect(setup).toBeVisible()
    await admin.getByLabel("Código de autenticación").fill(otp((await setup.innerText()).trim()))
    await admin.getByRole("button", { name: "Verificar código" }).click()
    await expect(admin).toHaveURL(/\/portal$/)

    await expect(center).toHaveURL(/\/portal$/)
    await center.goto("/portal/perfil")
    await center.getByLabel("Nombre institucional").fill(centerName)
    await center.getByLabel("Comuna", { exact: true }).fill("Viña del Mar")
    await center.getByRole("checkbox", { name: "Presencial", exact: true }).check()
    await center.getByRole("checkbox", { name: "Dermatología", exact: true }).check()
    await center.getByRole("button", { name: "Registrar centro", exact: true }).click()
    await expect(center).toHaveURL(/\/portal\/perfil\?centro=/)

    await expect(professional).toHaveURL(/\/portal$/)
    await professional.goto("/portal/perfil")
    await professional.getByLabel("Comuna", { exact: true }).fill("Viña del Mar")
    await professional.getByLabel("Años de experiencia").fill("5")
    await professional.getByRole("checkbox", { name: "Presencial", exact: true }).check()
    await professional.getByRole("checkbox", { name: "Dermatología", exact: true }).check()
    await professional.getByRole("checkbox", { name: "Lunes AM", exact: true }).check()
    await professional.getByRole("button", { name: "Guardar perfil", exact: true }).click()
    await expect(professional.getByRole("status").filter({ hasText: "Cambios guardados" })).toBeVisible()
    await professional.getByLabel("Número de inscripción").fill("912345")
    await professional.getByRole("button", { name: "Solicitar verificación" }).click()
    await expect(professional.getByRole("status").filter({ hasText: "Solicitud de verificación registrada" })).toBeVisible()

    await admin.goto(`/portal/profesionales/${proAccount.id}`)
    await admin.getByRole("combobox", { name: "Resultado", exact: true }).selectOption("verified")
    await admin.getByLabel("Referencia y motivo").fill("Registro local simulado de una cuenta de prueba, sin datos reales.")
    await admin.getByRole("button", { name: "Registrar resultado" }).click()
    await expect(admin.getByText("Verificado", { exact: true })).toBeVisible()

    await center.goto("/portal/solicitudes?nuevo=1")
    await center.getByLabel("Título de la solicitud").fill(`Solicitud de prueba ${tag}`)
    await center.getByRole("combobox", { name: "Especialidad requerida" }).selectOption("dermatologia")
    await center.getByRole("checkbox", { name: "Lunes AM", exact: true }).check()
    await center.getByLabel("Descripción y condiciones de colaboración").fill("Evaluación ambulatoria durante un bloque a la semana.")
    await center.getByRole("button", { name: "Crear borrador", exact: true }).click()
    await expect(center).toHaveURL(/\/portal\/solicitudes\/[\da-f-]+$/)
    const requestUrl = center.url()
    await center.getByRole("button", { name: "Enviar a revisión" }).click()
    await expect(center.getByText("En revisión", { exact: true })).toBeVisible()

    await admin.goto(requestUrl)
    const summary = `Atención ambulatoria en bloque semanal para prueba ${tag}.`
    await admin.getByLabel("Resumen público", { exact: false }).fill(summary)
    await admin.getByRole("button", { name: "Abrir oportunidad" }).click()
    const match = admin.locator("article").filter({ hasText: proName })
    await expect(match.getByText("Especialidad verificada", { exact: true })).toBeVisible()

    await professional.goto("/portal/oportunidades")
    await professional.locator("section").filter({ hasText: summary }).last().getByRole("button", { name: "Manifestar interés" }).click()
    await expect(professional.getByText("Cambios guardados.")).toBeVisible()

    await admin.reload()
    await match.getByRole("button", { name: "Invitar profesional" }).click()
    await expect(match.getByText("Invitación enviada", { exact: true })).toBeVisible()
    await center.reload()
    await expect(center.getByText(proName, { exact: true })).toHaveCount(0)

    await professional.goto("/portal/invitaciones")
    const invited = professional.locator("section").filter({ hasText: centerName }).last()
    await invited.getByRole("button", { name: "Autorizar presentación" }).click()
    await expect(invited.getByText("Consentimiento entregado", { exact: true })).toBeVisible()
    await admin.reload()
    await match.getByRole("button", { name: "Aprobar presentación" }).click()
    await expect(match.getByText("Presentación aprobada", { exact: true })).toBeVisible()
    await center.reload()
    await expect(center.getByText(proName, { exact: true })).toBeVisible()

    await match.getByText("Redactar propuesta", { exact: true }).click()
    await match.getByLabel("Arancel de consulta", { exact: false }).fill("34000")
    await match.getByLabel("Inicio de vigencia").fill(new Date().toISOString().slice(0, 10))
    await match.getByLabel("Condiciones de pago").fill("Transferencia mensual tras validación del centro.")
    await match.getByRole("button", { name: "Enviar propuesta", exact: true }).click()
    await expect(admin).toHaveURL(/\/portal\/propuestas\/[\da-f-]+$/)
    const proposalUrl = admin.url()

    await professional.goto(proposalUrl)
    await professional.getByLabel("Mensaje comercial", { exact: false }).fill("Confirmo la disponibilidad del bloque antes de enviar la contrapropuesta.")
    await professional.getByRole("button", { name: "Enviar mensaje comercial" }).click()
    await expect(professional.getByText("Confirmo la disponibilidad del bloque antes de enviar la contrapropuesta.", { exact: true })).toBeVisible()
    await professional.getByText("Redactar contrapropuesta", { exact: true }).click()
    await professional.getByLabel("Arancel de consulta", { exact: false }).fill("36000")
    await professional.getByRole("button", { name: "Enviar contrapropuesta" }).click()
    await expect(professional.getByRole("heading", { name: /Condiciones vigentes.*Versión 2/ })).toBeVisible()
    await professional.getByRole("button", { name: "Aceptar versión 2" }).click()
    await expect(professional.getByRole("button", { name: "Aceptar versión 2" })).toHaveCount(0)

    await center.goto(proposalUrl)
    await expect(center.getByText("Confirmo la disponibilidad del bloque antes de enviar la contrapropuesta.", { exact: true })).toBeVisible()
    await center.getByRole("button", { name: "Aceptar versión 2" }).click()
    await center.getByRole("link", { name: "Ver acuerdo asociado" }).click()
    await expect(center.getByRole("heading", { name: "Acuerdo de colaboración", exact: true })).toBeVisible()
    const agreementUrl = center.url()

    await admin.goto(agreementUrl)
    await admin.getByLabel("Documento firmado").setInputFiles({
      name: "acuerdo-prueba.pdf", mimeType: "application/pdf", buffer: fixturePdf(),
    })
    await admin.getByRole("button", { name: "Vincular documento" }).click()
    await expect(admin.getByRole("link", { name: "acuerdo-prueba.pdf" })).toBeVisible()
    await admin.getByRole("button", { name: "Activar acuerdo" }).click()
    await expect(admin.getByText("Activo", { exact: true })).toBeVisible()

    await professional.goto(agreementUrl)
    const file = professional.getByRole("link", { name: "acuerdo-prueba.pdf" })
    await expect(file).toBeVisible()
    const download = (await file.getAttribute("href"))!
    const pdf = await professional.request.get(download)
    expect(pdf.status()).toBe(200)
    expect(pdf.headers()["content-disposition"]).toMatch(/^attachment/)
    expect(await pdf.body()).toEqual(fixturePdf())
    const outsider = await browser.newContext({ baseURL: "http://localhost:3000" })
    expect((await outsider.request.get(download, { maxRedirects: 0 })).status()).toBe(307)
    await outsider.close()

    await admin.goto("/portal/crm")
    await admin.getByRole("link", { name: new RegExp(centerName) }).click()
    await admin.getByLabel("Persona de contacto").fill("Equipo Test")
    await admin.getByRole("combobox", { name: "Etapa" }).selectOption("active")
    await admin.getByRole("button", { name: "Guardar ficha comercial" }).click()
    await expect(admin.getByRole("status").filter({ hasText: "Cambios guardados" })).toBeVisible()
    await admin.getByRole("combobox", { name: "Tipo de actividad" }).selectOption("note")
    await admin.getByLabel("Detalle").fill("Solicitud finalizada de forma satisfactoria en la prueba local.")
    await admin.getByRole("button", { name: "Guardar actividad" }).click()
    await expect(admin.getByText("Solicitud finalizada de forma satisfactoria en la prueba local.", { exact: true })).toBeVisible()
    await admin.goto("/portal/estadisticas")
    await expect(admin.getByText("Acuerdos activos y vigentes", { exact: true })).toBeVisible()

    await Promise.all([centerContext.close(), professionalContext.close(), adminContext.close()])
  })
})
