import Link from "next/link"
import { ArrowLeft, ChevronRight, Inbox } from "lucide-react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { dateTime, statusLabel } from "@/lib/catalog"
import { eventLabels } from "@/lib/notification-copy"
import { portalAction } from "@/lib/portal-actions"
import type { TimelineEvent } from "@/lib/portal-data"
import { cn } from "@/lib/utils"

export function PageHeader({ title, description, back, actions }: { title: string; description?: string; back?: readonly [string, string]; actions?: React.ReactNode }) {
  return <div className="mb-7">
    {back && <Link href={back[0]} className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-accent hover:underline"><ArrowLeft size={16} aria-hidden="true" /> {back[1]}</Link>}
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="max-w-[22ch] font-heading text-[clamp(2rem,4vw,2.85rem)] leading-[1.07] font-extrabold tracking-[-.05em] text-ink">{title}</h1>
        {description && <p className="mt-2 max-w-[70ch] text-[15px] leading-6 text-muted">{description}</p>}
      </div>
      {actions}
    </div>
  </div>
}

export function Panel({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return <section className={cn("surface p-5 sm:p-6", className)}>{title && <h2 className="mb-4 text-lg font-extrabold tracking-[-.018em]">{title}</h2>}{children}</section>
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return <div className="surface grid justify-items-center gap-3 p-7 text-center sm:p-10">
    <span className="icon-tile" aria-hidden="true"><Inbox /></span>
    <h2 className="text-lg font-extrabold">{title}</h2>
    {children && <div className="max-w-[55ch] text-sm leading-6 text-muted">{children}</div>}
    {action}
  </div>
}

const positive = new Set(["open", "accepted", "active", "verified", "resolved"])
const caution = new Set(["submitted", "pending", "negotiating", "pending_signature", "paused"])
const negative = new Set(["rejected", "canceled", "revoked", "withdrawn"])

export function Status({ value, label }: { value: string; label?: string }) {
  return <span className={cn(
    "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold",
    positive.has(value) ? "bg-[#e2f4eb] text-[#0b6355]" :
      caution.has(value) ? "bg-[#fff2d6] text-[#6c4a0f]" :
        negative.has(value) ? "bg-[#ffebe7] text-[#862f2b]" : "bg-[#edf2f4] text-[#415b69]",
  )}><span className="size-1.5 rounded-full bg-current" aria-hidden="true" /> {label ?? statusLabel[value] ?? value}</span>
}

export function RecordLink({ href, title, meta, status }: { href: string; title: string; meta?: string; status?: React.ReactNode }) {
  return <Link href={href} className="flex items-center justify-between gap-3 px-4 py-4 hover:bg-[#f3faf6] sm:px-5">
    <div className="min-w-0">
      <span className="block text-sm font-extrabold sm:text-[15px]">{title}</span>
      {meta && <span className="mt-1 block text-xs text-muted sm:text-sm">{meta}</span>}
    </div>
    <span className="flex shrink-0 items-center gap-2">{status}<ChevronRight size={17} className="text-muted" aria-hidden="true" /></span>
  </Link>
}

export function QuickAction({ intent, data, submit }: { intent: string; data?: Record<string, string>; submit: string }) {
  return <ActionForm action={portalAction.bind(null, intent)} submit={submit} compact>
    {Object.entries(data ?? {}).map(([name, value]) => <input type="hidden" name={name} value={value} key={name} />)}
  </ActionForm>
}

export function Timeline({ events }: { events: TimelineEvent[] }) {
  if (!events.length) return <p className="text-sm text-muted">Aún no hay eventos registrados.</p>
  return <ul className="space-y-3">
    {events.map((item, index) => <li key={item.id ?? `${item.occurred_at}-${index}`} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2 text-sm">
      <span className="font-bold">{eventLabels[item.event] ?? item.event}</span>
      <time className="text-xs text-muted" dateTime={item.occurred_at}>{dateTime.format(new Date(item.occurred_at))}</time>
    </li>)}
  </ul>
}

export function Pagination({ path, index, size, count }: { path: string; index: number; size: number; count: number }) {
  if (index === 0 && count <= size) return null
  const separator = path.includes("?") ? "&" : "?"
  return <nav className="mt-4 flex flex-wrap items-center gap-3" aria-label="Paginación">
    {index > 0 && <Button asChild size="sm" variant="outline"><Link href={`${path}${separator}pagina=${index}`}>Anterior</Link></Button>}
    <span className="text-sm text-muted">Página {index + 1}</span>
    {count > (index + 1) * size && <Button asChild size="sm" variant="outline"><Link href={`${path}${separator}pagina=${index + 2}`}>Siguiente</Link></Button>}
  </nav>
}

export function pageIndex(value: string | string[] | undefined) {
  return typeof value === "string" && /^\d{1,5}$/.test(value) ? Math.max(0, Number(value) - 1) : 0
}

export function DetailGrid({ values }: { values: [string, React.ReactNode][] }) {
  return <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
    {values.map(([label, value]) => <div key={label} className="min-w-0">
      <dt className="text-xs font-bold text-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm font-bold text-ink">{value}</dd>
    </div>)}
  </dl>
}
