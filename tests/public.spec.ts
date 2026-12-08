import { expect, test } from "@playwright/test"

const routes = ["como-funciona", "centros-medicos", "profesionales", "especialidades", "oportunidades", "nosotros", "preguntas-frecuentes", "contacto", "privacidad", "terminos", "registro", "ingresar"]

test("inicio con acceso a ambas audiencias", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: /Conectamos especialistas\. Ampliamos tu atención/ })).toBeVisible()
  await page.getByRole("link", { name: "Soy un centro médico", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Encuentra especialistas para tu centro médico" })).toBeVisible()
  await page.getByRole("link", { name: "Registrar mi centro", exact: true }).click()
  await expect(page.getByRole("radio", { name: "Centro médico" })).toBeChecked()
  await page.goto("/")
  await page.getByRole("link", { name: "Soy profesional especialista", exact: true }).click()
  await page.getByRole("link", { name: "Crear perfil profesional", exact: true }).click()
  await expect(page.getByRole("radio", { name: "Profesional", exact: true })).toBeChecked()
})

test("páginas corporativas y filtros tienen rutas funcionales", async ({ page }) => {
  for (const route of routes) {
    const response = await page.goto(`/${route}`)
    expect(response?.status(), route).toBe(200)
    await expect(page.getByRole("heading", { level: 1 }), route).toBeVisible()
  }
  await page.goto("/preguntas-frecuentes")
  await page.getByText("¿Qué hace Redvia Salud?", { exact: true }).click()
  await expect(page.getByText("Redvia coordina oportunidades de colaboración", { exact: false })).toBeVisible()
  await page.goto("/especialidades")
  await page.getByRole("link", { name: "Cardiología", exact: true }).click()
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
  await menu.getByRole("link", { name: "Oportunidades" }).click()
  await expect(page.getByRole("heading", { name: "Oportunidades de colaboración" })).toBeVisible()
  await expect(menu).toBeHidden()
})

test("etapas del proceso con teclado y preferencia de movimiento reducido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(page.locator(".home-network")).toHaveCSS("animation-name", "none")
  await page.getByRole("navigation", { name: "Navegación principal" }).getByRole("link", { name: "Cómo funciona" }).click()
  const stages = page.locator("main details")
  await expect(stages.first()).toHaveAttribute("open", "")
  await stages.nth(1).locator("summary").press("Enter")
  await expect(stages.nth(1)).toHaveAttribute("open", "")
  await expect(stages.first()).not.toHaveAttribute("open", "")
  await expect(page.getByText("Redvia contrasta requisitos", { exact: false })).toBeVisible()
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
  if (!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !process.env.TURNSTILE_SECRET_KEY) {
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
