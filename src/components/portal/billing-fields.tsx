"use client"
import { useState } from "react"
import { Field, Input, Select } from "@/components/ui/fields"

export const models = [
  ["shares","Reparto del total entre las tres partes"],["percent","Comisión porcentual de Redvia"],
  ["fixed_month","Comisión fija mensual"],["fixed_visit","Comisión fija por consulta"],["none","Sin comisión de Redvia"],
] as const
export function BillingFields({ fee }: { fee: number | null }) {
  const [model, setModel] = useState("")
  return <>
    <Field label="Mes de aplicación"><Input name="month" type="month" required /></Field>
    <Field label="Arancel aplicable en CLP"><Input name="fee" type="number" min={0} max={1000000000} defaultValue={fee ?? ""} required /></Field>
    <Field label="Modelo económico"><Select name="model" choices={models} placeholder="Selecciona el modelo pactado" value={model} onChange={e => setModel(e.target.value)} required /></Field>
    {["percent","fixed_month","fixed_visit"].includes(model) && <Field label={model === "percent" ? "Comisión sobre el total (%)" : "Comisión fija en CLP"}>
      <Input key={model} name="commission" type="number" min={0} max={model === "percent" ? 100 : 1000000000} step={model === "percent" ? ".01" : "1"} required /></Field>}
    {model && <Field label={model === "shares" ? "Participación del centro sobre el total (%)" : "Participación del centro después de comisión (%)"}><Input name="center" type="number" min={0} max={100} step=".01" required /></Field>}
    {model === "shares" ? <Field label="Participación del especialista sobre el total (%)" hint="El porcentaje restante corresponde a Redvia."><Input name="professional" type="number" min={0} max={100} step=".01" required /></Field> :
      model && <p className="text-sm text-muted">El especialista recibe el saldo después de la comisión única de Redvia y la participación del centro.</p>}
    <Field label="Referencia de las condiciones pactadas"><Input name="basis" minLength={4} maxLength={240} placeholder="Cláusula o anexo del acuerdo" required /></Field>
  </>
}

