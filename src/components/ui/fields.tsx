import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return <label className={cn("field", className)}>{label}{children}{hint && <span className="text-xs leading-5 font-medium text-muted">{hint}</span>}</label>
}

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={cn("control", props.className)} />
}

export function TextArea(props: ComponentProps<"textarea">) {
  return <textarea {...props} className={cn("control", props.className)} />
}

export type Choice = readonly [string, string]

export function Select({ choices, placeholder, ...props }: ComponentProps<"select"> & { choices: readonly Choice[]; placeholder?: string }) {
  return (
    <select {...props} className={cn("control", props.className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {choices.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </select>
  )
}

export function CheckGroup({
  name, legend, choices, selected = [],
}: { name: string; legend: string; choices: readonly Choice[]; selected?: readonly string[] }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map(([value, label]) => (
          <label key={value} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm has-checked:border-[#7ab7aa] has-checked:bg-mint">
            <input type="checkbox" className="size-4 accent-accent" name={name} value={value} defaultChecked={selected.includes(value)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
