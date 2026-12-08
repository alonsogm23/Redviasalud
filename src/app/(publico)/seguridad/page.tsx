import type { Metadata } from "next"
import Link from "next/link"
import { AuthPanel } from "@/components/auth-panel"
import { MfaCode, MfaEnroll } from "@/components/mfa-enroll"
import { Button } from "@/components/ui/button"
import { logout } from "@/lib/auth-actions"
import { accountSession } from "@/lib/portal-session"

export const metadata: Metadata = { title: "Verificación en dos pasos", robots: "noindex,nofollow" }

export default async function AccountSecurity() {
  const { client } = await accountSession()
  const [factors, assurance] = await Promise.all([client.auth.mfa.listFactors(), client.auth.mfa.getAuthenticatorAssuranceLevel()])
  const active = factors.data?.totp[0]
  return <AuthPanel title="Verificación en dos pasos" description="Protege el acceso a tu cuenta con un código de tu aplicación autenticadora.">
    {factors.error ? <p role="alert" className="text-muted">No pudimos consultar los métodos de seguridad. Recarga la página.</p> :
      assurance.data?.currentLevel === "aal2" ? <Button asChild><Link href="/portal">Continuar al portal</Link></Button> :
      active ? <MfaCode factor={active.id} /> : <MfaEnroll />}
    <form action={logout} className="mt-5"><Button type="submit" variant="outline">Cerrar sesión</Button></form>
  </AuthPanel>
}
