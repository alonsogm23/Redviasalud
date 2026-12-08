import { expect, test } from "@playwright/test"

test("inicio con acceso a ambas audiencias", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: /Conectamos especialistas\. Ampliamos tu atención/ })).toBeVisible()
  await page.getByRole("link", { name: "Soy un centro médico", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Encuentra especialistas para tu centro médico" })).toBeVisible()
  await page.getByRole("link", { name: "Registrar mi centro", exact: true }).click()
  await expect(page.getByRole("radio", { name: "Centro médico" })).toBeChecked()
  await page.goto("/")
  await page.getByRole("link", { name: "Soy profesional", exact: true }).click()
  await page.getByRole("link", { name: "Crear perfil profesional", exact: true }).click()
  await expect(page.getByRole("radio", { name: "Profesional", exact: true })).toBeChecked()
})

test("páginas corporativas y filtros tienen rutas funcionales", async ({ page }) => {
  const routes = ["como-funciona", "centros-medicos", "profesionales", "especialidades", "oportunidades", "nosotros", "preguntas-frecuentes", "contacto", "privacidad", "terminos"]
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
})

test("diseño móvil y navegación sin desbordamiento horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/")
  const dimensions = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
  expect(dimensions[0]).toBe(dimensions[1])
  await page.getByRole("button", { name: "Abrir menú" }).click()
  const menu = page.getByRole("navigation", { name: "Navegación móvil" })
  await expect(menu).toBeVisible()
  await menu.getByRole("link", { name: "Oportunidades" }).click()
  await expect(page.getByRole("heading", { name: "Oportunidades de colaboración" })).toBeVisible()
  await expect(menu).toHaveCount(0)
})

test("portal y envío de correos requieren autorización", async ({ page, request }) => {
  await page.goto("/portal/acuerdos")
  await expect(page).toHaveURL(/\/ingresar$/)
  const response = await request.get("/api/cron/notificaciones")
  expect(response.status()).toBe(401)
})
