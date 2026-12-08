import Link from "next/link"
import { cn } from "@/lib/utils"

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" aria-label="Redvia Salud, inicio" className={cn("brand", light && "brand-light")}>
      <span className="brand-mark" aria-hidden="true">R<span /></span>
      <span aria-hidden="true" className="brand-word">Redvia<span>SALUD</span></span>
    </Link>
  )
}
