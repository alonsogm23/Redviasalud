"use client"

import { Button } from "@/components/ui/button"

export default function PortalError({ reset }: { reset: () => void }) {
  return <section className="surface p-7">
    <h1 className="text-2xl font-extrabold">No pudimos cargar el portal</h1>
    <p className="mt-3 text-muted">Vuelve a intentarlo para consultar tus datos.</p>
    <Button className="mt-5" onClick={reset}>Volver a intentar</Button>
  </section>
}
