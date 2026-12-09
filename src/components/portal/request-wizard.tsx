"use client"
import { useActionState, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { CheckGroup, Field, Input, Select, TextArea } from "@/components/ui/fields"
import { collaboration, modalities, shifts, specialties, specialtyLabel, modalityLabel } from "@/lib/catalog"
import { portalAction } from "@/lib/portal-actions"

export function RequestWizard({ center, modes }: {center:string;modes:string[]}) {
  const [step,setStep]=useState(0)
  const [review,setReview]=useState<string[]>([])
  const [state,submit,pending]=useActionState(portalAction.bind(null,"opportunity_save"),null)
  const form=useRef<HTMLFormElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const steps=["Define la búsqueda","Indica los bloques y condiciones","Revisa tu solicitud"]
  function go(next:number) {
    if (next>step && form.current) {
      const current=form.current.querySelector<HTMLElement>("[data-step='"+step+"']")
      const controls=current?.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>("input,select,textarea")
      if (controls && Array.from(controls).some(control=>!control.reportValidity())) return
      const data=new FormData(form.current)
      const names=Object.fromEntries(shifts)
      setReview([String(data.get("title")),specialtyLabel[String(data.get("specialty"))],modalityLabel[String(data.get("modality"))],
        data.getAll("schedule").map(s=>names[String(s)]).join(", ") || "Horario por coordinar",String(data.get("description"))])
    }
    setStep(next)
    requestAnimationFrame(()=>heading.current?.focus())
  }
  return <form ref={form} action={submit} onReset={e=>e.preventDefault()} onSubmit={e=>{if(step<2){e.preventDefault();go(step+1)}}}>
    <input type="hidden" name="center" value={center} /><input type="hidden" name="id" value="" />
    <p className="text-sm font-bold text-accent">Paso {step+1} de 3</p><h3 ref={heading} tabIndex={-1} className="mb-5 text-lg font-bold">{steps[step]}</h3>
    <div hidden={step!==0} data-step="0"><div className="grid gap-4">
      <Field label="Título de la solicitud"><Input name="title" minLength={5} maxLength={140} placeholder="Ej. Especialista para un bloque online" required /></Field>
      <Field label="Especialidad requerida"><Select name="specialty" choices={specialties.map(([code,label])=>[code,label])} placeholder="Selecciona especialidad" required /></Field>
      <Field label="Modalidad de atención"><Select name="modality" choices={modalities.filter(([v])=>modes.includes(v))} defaultValue={modes.includes("telemedicina")?"telemedicina":modes[0]} required /></Field>
    </div></div>
    <div hidden={step!==1} data-step="1"><div className="grid gap-4">
      <CheckGroup name="schedule" legend="Bloques de atención (opcional)" choices={shifts} />
      <Field label="Forma de colaboración"><Select name="kind" choices={collaboration} required /></Field>
      <Field label="Descripción y condiciones de colaboración"><TextArea name="description" minLength={12} maxLength={2400} required /></Field>
      <details><summary className="cursor-pointer text-sm font-bold text-accent">Experiencia y requisitos adicionales</summary><div className="mt-3 grid gap-3">
        <Field label="Años mínimos de experiencia"><Input name="min_experience" type="number" defaultValue={0} min={0} max={80} required /></Field>
        <Field label="Otros requisitos"><TextArea name="requirements" maxLength={1200} /></Field></div></details>
    </div></div>
    {step===2 && <div className="rounded-xl bg-mint p-4"><dl className="grid gap-2 text-sm">{["Búsqueda","Especialidad","Modalidad","Bloques","Condiciones"].map((label,i)=><div key={label}><dt className="font-bold">{label}</dt><dd className="break-words">{review[i]}</dd></div>)}</dl>
      <p className="mt-4 text-sm">Podrás ajustar el borrador y enviarlo a Redvia para revisión.</p></div>}
    <div className="mt-5 flex flex-wrap gap-2">{step>0 && <Button type="button" variant="outline" disabled={pending} onClick={()=>go(step-1)}>Volver</Button>}
      {step<2 ? <Button key="next" type="button" onClick={()=>go(step+1)}>Continuar</Button> : <Button key="save" type="submit" disabled={pending}>{pending?"Guardando…":"Crear borrador"}</Button>}</div>
    {state && <p className="mt-3 text-sm" role={state.ok?"status":"alert"}>{state.message}</p>}
  </form>
}

