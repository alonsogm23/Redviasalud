import { existsSync } from "node:fs"
import { loadEnvFile } from "node:process"
import { defineConfig, devices } from "@playwright/test"

if (existsSync(".env.local")) loadEnvFile(".env.local")

const local = process.env.REDVIA_TEST_SUPABASE === "1"
const localMail = {
  CRON_SECRET: "synthetic-local-cron", RESEND_API_KEY: "synthetic-mail-key", REDVIA_MAIL_FROM: "avisos@example.test",
  REDVIA_LEADS_TO: "equipo-redvia@example.test", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "synthetic-widget-site", TURNSTILE_SECRET_KEY: "synthetic-widget-secret",
  NODE_OPTIONS: [process.env.NODE_OPTIONS, "--require=" + process.cwd() + "/tests/support/local-providers.cjs"].filter(Boolean).join(" "),
}
const baseURL = "http://localhost:3000"
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- --port 3000",
    url: baseURL,
    env: local ? localMail : undefined,
    reuseExistingServer: !local && !process.env.CI,
    timeout: 90_000,
  },
})
