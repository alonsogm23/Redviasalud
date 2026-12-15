import Link from "next/link"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { Brand } from "@/components/brand"
import { advancedPortal, authIsConfigured } from "@/lib/env"

export function AuthPanel({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <section className="marketing-auth">
    <div className="shell auth-shell">
      <Link href="/" className="auth-back"><ArrowLeft size={17} aria-hidden="true" /> Volver al inicio</Link>
      <div className="auth-layout">
        <div className="auth-form">
          <h1>{title}</h1>
          <p className="auth-description">{description}</p>
          {!authIsConfigured() && <p className="auth-unavailable">El acceso al portal aún no está habilitado en este entorno.</p>}
          <div className="auth-fields">{children}</div>
        </div>
        <aside className="auth-aside">
          <div className="auth-brand"><Brand variant="symbol" /></div>
          <div>
            <p className="auth-aside-title">{advancedPortal ? "Tu espacio de colaboración" : "Gestión comercial"}</p>
            <p className="auth-aside-copy">{advancedPortal ? "Gestiona tu perfil, revisa oportunidades y sigue tus acuerdos en el portal de Redvia Salud." : "Revisa las solicitudes, organiza los contactos y da seguimiento a cada negociación."}</p>
          </div>
          <p className="auth-private"><ShieldCheck size={18} aria-hidden="true" /> Acceso privado a tu cuenta</p>
        </aside>
      </div>
    </div>
  </section>
}
