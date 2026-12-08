import * as Sentry from "@sentry/nextjs"

export async function register() {
  if (!process.env.SENTRY_DSN) return
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.REDVIA_ENV ?? process.env.VERCEL_ENV ?? "development",
    defaultIntegrations: false,
    tracesSampleRate: 0,
    beforeSend(event) {
      // Avoid sending contact data, form submissions, storage URLs or Supabase tokens.
      delete event.request
      delete event.user
      delete event.extra
      delete event.breadcrumbs
      delete event.contexts?.trace?.data
      for (const exception of event.exception?.values ?? []) {
        exception.value = exception.type ?? "Server error"
        for (const frame of exception.stacktrace?.frames ?? []) {
          delete frame.vars
          delete frame.pre_context
          delete frame.post_context
          delete frame.context_line
        }
      }
      return event
    },
  })
}

export const onRequestError = Sentry.captureRequestError
