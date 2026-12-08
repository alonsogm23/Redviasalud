import Link from "next/link"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"

export function MarketingLink({
  href, children, variant = "primary", className,
}: { href: string; children: React.ReactNode; variant?: "primary" | "outline" | "light"; className?: string }) {
  return <Link href={href} className={cn("marketing-button", `marketing-button--${variant}`, className)}>
    {children}<ArrowUpRight size={17} aria-hidden="true" />
  </Link>
}

export function TextLink({ href, children, external = false }: { href: string; children: React.ReactNode; external?: boolean }) {
  return <Link
    href={href}
    className="marketing-text-link"
    target={external ? "_blank" : undefined}
    rel={external ? "noreferrer" : undefined}
  >
    {children}
    {external ? <ArrowUpRight size={17} aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}
  </Link>
}

export function PublicTitle({
  label, title, summary, children, tone = "light",
}: { label?: string; title: string; summary: string; children?: React.ReactNode; tone?: "light" | "dark" }) {
  return <section className={`marketing-intro marketing-intro--${tone}`}>
    <div className="shell">
      {label && <p className="marketing-kicker">{label}</p>}
      <h1 className="marketing-title">{title}</h1>
      <p className="marketing-lede">{summary}</p>
      {children}
    </div>
  </section>
}

export function ClosingBand({
  title, summary, href, action,
}: { title: string; summary: string; href: string; action: string }) {
  return <section className="shell marketing-section marketing-section--compact">
    <div className="marketing-closing">
      <div>
        <h2>{title}</h2>
        <p>{summary}</p>
      </div>
      <MarketingLink href={href} variant="light">{action}</MarketingLink>
    </div>
  </section>
}
