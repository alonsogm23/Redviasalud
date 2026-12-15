"use client"

import Link from "next/link"
import { useActionState, useEffect, useRef } from "react"
import { ArrowRight, CheckCircle2 } from "lucide-react"
import { captureInterest } from "@/lib/lead-action"
import { regions, specialties } from "@/lib/catalog"
import { Field, Input, Select, CheckGroup } from "@/components/ui/fields"
import { Button } from "@/components/ui/button"
import { TurnstileField } from "@/components/turnstile"

const choices = specialties.map(([code, label]) => [code, label] as const)

export function LeadForm({ center, enabled, initialSpecialty }: { center: boolean; enabled: boolean; initialSpecialty: string }) {
  const [state, submit, pending] = useActionState(captureInterest.bind(null, center ? "center" : "professional"), null)
  const confirmation = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (state?.ok) confirmation.current?.focus() }, [state])
  if (state?.ok) return <div className="lead-confirmation" role="status">
    <CheckCircle2 size={32} aria-hidden="true" /><h2 ref={confirmation} tabIndex={-1}>Solicitud recibida</h2>
    <p>{state.message}</p><Link className="marketing-text-link" href="/">Volver al inicio <ArrowRight size={16} aria-hidden="true" /></Link>
  </div>
  return <form action={submit} onReset={event => event.preventDefault()} aria-busy={pending}>
    {!enabled && <p role="status" data-service-notice className="mb-4 rounded-lg bg-mint p-3 text-sm text-ink">La recepción de solicitudes está pendiente de habilitación en este entorno.</p>}
    <fieldset disabled={pending || !enabled} className="grid min-w-0 gap-4">
      <legend className="mb-4 text-xl font-extrabold">Datos de contacto</legend>
      <p className="text-sm text-muted">Usa solo datos comerciales. Omite datos de pacientes e información clínica.</p>
      <Field label={center ? "Nombre institucional" : "Nombre completo"}><Input name="name" autoComplete={center ? "organization" : "name"} minLength={2} maxLength={140} required /></Field>
      {center && <Field label="Persona de contacto"><Input name="person" autoComplete="name" minLength={2} maxLength={140} required /></Field>}
      <Field label="Región"><Select name="region" choices={regions} placeholder="Selecciona una región" required /></Field>
      <Field label={center ? "Comuna del centro" : "Ubicación (comuna o ciudad)"}><Input name="location" autoComplete="address-level2" minLength={2} maxLength={100} required /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Correo electrónico"><Input name="email" type="email" autoComplete="email" maxLength={254} required /></Field>
        <Field label="Teléfono de contacto"><Input name="phone" type="tel" autoComplete="tel" placeholder="+56 9 1234 5678" maxLength={32} required /></Field>
      </div>
      <Field label={center ? "Especialidad que necesitas incorporar" : "Tu especialidad"}><Select name="specialties" defaultValue={initialSpecialty} choices={choices} placeholder="Selecciona una especialidad" required /></Field>
      {center ? <details className="lead-specialties"><summary>Agregar otras especialidades</summary>
        <CheckGroup name="specialties" legend="Especialidades adicionales" choices={choices} /></details> :
        <Field label="Disponibilidad aproximada para telemedicina"><Input name="availability" placeholder="Ej. Martes y jueves por la mañana" minLength={2} maxLength={160} required /></Field>}
      <div hidden aria-hidden="true"><label>Sitio web<Input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-2 text-sm text-muted"><input className="mt-1 accent-accent" type="checkbox" name="privacy" required />
        <span>Autorizo a Redvia Salud a usar estos datos para contactarme sobre colaboraciones por telemedicina. Leí la <Link href="/privacidad" className="font-bold text-accent underline">política de privacidad</Link>.</span>
      </label>
      {enabled && <TurnstileField submission={state} />}
      {state && <p role="alert" className="text-sm font-bold text-[#8b3020]">{state.message}</p>}
      <Button type="submit" className="w-fit">{pending ? "Enviando…" : "Enviar mi interés"}<ArrowRight aria-hidden="true" /></Button>
    </fieldset>
  </form>
}

