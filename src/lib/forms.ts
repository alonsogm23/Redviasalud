import { z } from "zod"

export type FormState = { ok: boolean; message: string } | null

export const invalid = (message: string): NonNullable<FormState> => ({ ok: false, message })
export const saved = (message = "Cambios guardados."): NonNullable<FormState> => ({ ok: true, message })
export const bounded = (min: number, max: number) => z.string().trim().min(min).max(max)
export const emailAddress = z.email().max(254).transform((value) => value.toLowerCase())
export const captchaResponse = z.string().max(2048).optional()
export const idSchema = z.uuid()

export function input(data: FormData) {
  return Object.fromEntries([...data].filter(([key]) => !key.startsWith("$ACTION_")))
}
