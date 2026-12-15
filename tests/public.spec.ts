import { expect, test } from "@playwright/test"

test.setTimeout(60_000)
const advanced = process.env.REDVIA_ADVANCED_PORTAL === "true"
const routes = ["como-funciona", "centros-medicos", "profesionales", "especialidades", "nosotros", "preguntas-frecuentes", "contacto", "privacidad", "terminos", "ingresar", ...(advanced ? ["registro", "oportunidades"] : ["interes/centro", "interes/especialista"])]

test("inicio con acceso a ambas audiencias", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByText("Especialistas por telemedicina", { exact: true })).toHaveCount(0)
  await expect(page.getByText("Conectamos centros médicos con especialistas que atienden online desde distintas regiones de Chile", { exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Más especialidades para tu centro médico, sin límites geográficos." })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Conectamos especialistas. Ampliamos tu atención." })).toBeVisible()
  await page.getByRole("link", { name: /Incorpora especialistas/ }).click()
  await expect(page).toHaveURL(/\/interes\/centro$/)
  await expect(page.getByLabel("Nombre institucional")).toBeVisible()
  await expect(page.locator("input[type=password]")).toHaveCount(0)
  await page.goto("/")
  await page.getByRole("link", { name: /Amplía tus oportunidades/ }).click()
  await expect(page).toHaveURL(/\/interes\/especialista$/)
  await expect(page.getByLabel("Disponibilidad aproximada para telemedicina")).toBeVisible()
  await expect(page.locator("input[type=password]")).toHaveCount(0)
  if (advanced) await expect(page.getByRole("link", {name:"Ingresar",exact:true})).toBeVisible()
  else {
    await expect(page.locator('a[href="/ingresar"],a[href^="/registro"],a[href^="/oportunidades"]')).toHaveCount(0)
    for (const hidden of ["/registro?tipo=centro", "/oportunidades"]) {
      await page.goto(hidden)
      await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible()
    }
  }
})

test("el gráfico de colaboración online conserva el texto completo en cada tarjeta", async ({ page }) => {
  await page.goto("/")
  const board = page.getByRole("figure", { name: /Cómo se construye una colaboración/ })
  const cards = board.locator(".collaboration-source, .collaboration-review, .collaboration-outcome")
  const copy = [
    ["Centro médico", "Necesita un especialista", "Atención online · Martes AM"],
    ["Especialista", "Disponible para atención online", "Telemedicina · Martes AM"],
    ["Redvia revisa la compatibilidad", "Especialidad, modalidad online y disponibilidad"],
    ["Propuesta de colaboración", "Las partes revisan las condiciones y coordinan la atención online."],
  ]
  for (const [index, lines] of copy.entries()) {
    for (const line of lines) await expect(cards.nth(index).getByText(line, { exact: true })).toBeVisible()
  }
  await expect(board).not.toContainText(/cardiología|psiquiatría|presencial/i)
  await page.evaluate(() => document.fonts.ready)
  for (const [width, scale] of [[320, 100], [320, 150], [320, 200], [390, 100], [390, 200], [768, 100], [900, 100], [1440, 100]]) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate((percent) => { document.documentElement.style.fontSize = percent + "%" }, scale)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `Ancho de página a ${scale} %`).toBe(width)
    const clipped = await cards.evaluateAll((elements) => elements.flatMap((card) => {
      const bounds = card.getBoundingClientRect()
      const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT)
      const outside = []
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim()) continue
        const range = document.createRange()
        range.selectNodeContents(node)
        const lines = Array.from(range.getClientRects())
        if (lines.some((line) => line.left < bounds.left - 1 || line.right > bounds.right + 1 ||
          line.top < bounds.top - 1 || line.bottom > bounds.bottom + 1)) outside.push(node.textContent)
      }
      return outside
    }))
    expect(clipped, `Texto cortado a ${width} px con letra al ${scale} %`).toEqual([])
  }
})

test("páginas corporativas y filtros tienen rutas funcionales", async ({ page }) => {
  for (const route of routes) {
    const response = await page.goto(`/${route}`)
    expect(response?.status(), route).toBe(200)
    await expect(page.getByRole("heading", { level: 1 }), route).toBeVisible()
  }
  await page.goto("/preguntas-frecuentes")
  await page.getByText("¿Qué hace Redvia Salud?", { exact: true }).click()
  await expect(page.getByText("Redvia conecta a los centros médicos con especialistas que pueden atender online.", { exact: false })).toBeVisible()
  await page.getByText("¿Quién presta la atención online y organiza la videollamada?", { exact: true }).click()
  await expect(page.getByText("El especialista realiza la prestación médica y Redvia coordina la relación comercial.", { exact: false })).toBeVisible()
  await page.goto("/especialidades")
  await page.getByRole("link", { name: "Cardiología", exact: true }).click()
  if (!advanced) {
    await expect(page.locator('select[name="specialties"]')).toHaveValue("cardiologia")
    return
  }
  await expect(page.getByRole("combobox", { name: "Especialidad", exact: true })).toHaveValue("cardiologia")
  await page.getByRole("link", { name: "Limpiar filtros" }).click()
  await expect(page.getByRole("combobox", { name: "Especialidad", exact: true })).toHaveValue("")
  await page.getByRole("textbox", { name: "Buscar" }).fill("Valparaíso")
  await page.getByRole("button", { name: "Buscar", exact: true }).click()
  await expect(page).toHaveURL(/\bbuscar=Valpara%C3%ADso/)
  await expect(page.getByRole("textbox", { name: "Buscar" })).toHaveValue("Valparaíso")
})

test("diseño móvil y navegación sin desbordamiento horizontal", async ({ page }) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 320, height: 750 })
  for (const route of ["", ...routes]) {
    await page.goto(`/${route}`)
    const dimensions = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(dimensions[0], route).toBe(dimensions[1])
  }
  await page.goto("/")
  const trigger = page.getByRole("button", { name: /menú/ })
  await trigger.click()
  const menu = page.getByRole("navigation", { name: "Navegación móvil" })
  await expect(menu).toBeVisible()
  await menu.getByRole("link", { name: "Cómo funciona" }).focus()
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await expect(menu).toBeHidden()
  await trigger.click()
  await menu.getByRole("link", { name: advanced ? "Oportunidades" : "Especialidades" }).click()
  await expect(page).toHaveURL(advanced ? /oportunidades$/ : /especialidades$/)
  await expect(menu).toBeHidden()
})

test("etapas del proceso con teclado y preferencia de movimiento reducido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(page.locator(".collaboration-board")).toHaveCSS("animation-name", "none")
  await page.getByRole("link", { name: "Conocer cómo funciona", exact: true }).click()
  const stages = page.locator("main details")
  await expect(stages.first()).toHaveAttribute("open", "")
  await expect(page.getByText("Ejemplo ilustrativo · Psiquiatría infantojuvenil")).toBeVisible()
  await expect(stages.first().getByLabel("Título de la solicitud")).toHaveValue("Psiquiatría infantojuvenil")
  await expect(stages.first().getByLabel("Modalidad de atención")).toHaveValue("Telemedicina")
  await expect(stages.first().getByLabel("Bloques de atención")).toHaveValue("Martes AM")
  await stages.nth(1).locator("summary").press("Enter")
  await expect(stages.nth(1)).toHaveAttribute("open", "")
  await expect(stages.first()).not.toHaveAttribute("open", "")
  await expect(page.getByText("La presentación requiere autorización del profesional", { exact: false })).toBeVisible()
  const route = page.getByRole("navigation", { name: "Etapas de una colaboración" })
  await route.getByRole("link", { name: /Propuesta/ }).click()
  await expect(stages.nth(2)).toHaveAttribute("open", "")
  await expect(page.getByText("En negociación", { exact: true })).toBeVisible()
  await route.getByRole("link", { name: /Acuerdo/ }).click()
  await expect(stages.nth(3)).toHaveAttribute("open", "")
  await expect(page.getByText("Pendiente de firma", { exact: true })).toBeVisible()
  await page.goto("/centros-medicos")
  await page.getByRole("link", { name: "Ver cómo se revisa una propuesta", exact: true }).click()
  await expect(page).toHaveURL(/\/como-funciona#etapa-propuesta$/)
  await expect(stages.nth(2)).toHaveAttribute("open", "")
})

test("contacto valida campos obligatorios y muestra el estado del servicio local", async ({ page }) => {
  await page.goto("/contacto")
  const consent = page.getByRole("checkbox")
  const button = page.getByRole("button", { name: "Enviar mensaje" })
  await page.getByRole("textbox", { name: "Nombre", exact: true }).fill("Revisión de Redvia")
  await page.getByRole("textbox", { name: "Correo electrónico", exact: true }).fill("revision@example.com")
  await page.getByRole("combobox", { name: "Motivo" }).selectOption("other")
  await page.getByRole("textbox", { name: "Mensaje" }).fill("Revisión local del formulario de contacto.")
  await button.click()
  await expect(consent).toBeFocused()
  expect(await consent.evaluate((field: HTMLInputElement) => field.validity.valueMissing)).toBe(true)
  if (!process.env.REDVIA_TEST_SUPABASE && !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !process.env.TURNSTILE_SECRET_KEY) {
    await consent.check()
    await button.click()
    await expect(page.locator("main").getByRole("alert")).toContainText("El formulario de contacto aún no está habilitado")
  }
})

test("portal y envío de correos requieren autorización", async ({ page, request }) => {
  await page.goto("/portal/acuerdos")
  await expect(page).toHaveURL(/\/ingresar$/)
  const response = await request.get("/api/cron/notificaciones")
  expect(response.status()).toBe(401)
})
