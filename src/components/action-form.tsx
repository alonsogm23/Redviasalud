"use client"

import { CheckCircle2, CircleAlert } from "lucide-react"
import { useActionState } from "react"
import type { FormState } from "@/lib/forms"
import { Button } from "@/components/ui/button"
import { TurnstileField } from "@/components/turnstile"

export function ActionForm({
  action, children, submit, className, captcha = false, compact = false,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>
  children?: React.ReactNode
  submit: string
  className?: string
  captcha?: boolean
  compact?: boolean
}) {
  const [state, formAction, pending] = useActionState(action, null)
  return (
    <form action={formAction} className={className} aria-busy={pending}>
      <fieldset disabled={pending} className={compact ? "grid min-w-0 gap-2" : "grid min-w-0 gap-4"}>
        {children}
        {captcha && <TurnstileField submission={state} />}
        <Button type="submit" className="w-fit" size={compact ? "sm" : "default"}>{pending ? "Procesando…" : submit}</Button>
      </fieldset>
      {state && <p
        role={state.ok ? "status" : "alert"}
        className={`mt-3 flex max-w-prose items-start gap-2 rounded-lg p-2.5 text-sm ${state.ok ? "bg-mint text-[#07544b]" : "bg-[#fff0eb] text-[#8b3020]"}`}
      >
        {state.ok ? <CheckCircle2 size={17} className="mt-0.5 shrink-0" aria-hidden="true" /> : <CircleAlert size={17} className="mt-0.5 shrink-0" aria-hidden="true" />}
        {state.message}
      </p>}
    </form>
  )
}
