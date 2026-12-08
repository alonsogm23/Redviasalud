import type { Metadata } from "next"
import Link from "next/link"
import { ActionForm } from "@/components/action-form"
import { AuthPanel } from "@/components/auth-panel"
import { confirmEmail } from "@/lib/auth-actions"

export const metadata: Metadata = { title: "Confirmar acceso", robots: "noindex,nofollow" }

export default async function Confirm({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const { token_hash: token, type } = await searchParams
  const usable = typeof token === "string" && token.length >= 20 && token.length <= 200 && (type === "signup" || type === "recovery")
  return <AuthPanel title="Confirma tu acceso" description="Continúa para validar el enlace que enviamos a tu correo.">
    {usable ? <ActionForm action={confirmEmail} submit="Confirmar y continuar">
      <input type="hidden" name="token_hash" value={token} /><input type="hidden" name="type" value={type} />
    </ActionForm> : <p className="text-muted">Este enlace es inválido. Puedes <Link href="/recuperar" className="font-bold text-accent underline">solicitar un enlace nuevo</Link>.</p>}
  </AuthPanel>
}
