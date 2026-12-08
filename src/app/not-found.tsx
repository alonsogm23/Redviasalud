import Link from "next/link"
import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return <main className="shell py-14" id="contenido">
    <Brand />
    <h1 className="section-title mt-10">Página no encontrada</h1>
    <p className="mt-3 text-muted">Revisa la dirección o vuelve al inicio de Redvia Salud.</p>
    <Button className="mt-6" asChild><Link href="/">Volver al inicio</Link></Button>
  </main>
}
