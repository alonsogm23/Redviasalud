"use client"

import { useEffect } from "react"

function revealStage(hash: string) {
  if (!hash.startsWith("#etapa-")) return
  const panel = document.getElementById(hash.slice(1))
  const stage = panel?.closest(".journey-steps details")
  if (!panel || !(stage instanceof HTMLDetailsElement) || stage.open) return

  stage.open = true
  panel.scrollIntoView()
  panel.focus({ preventScroll: true })
}

export function JourneyNavigation({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const revealLinkedStage = () => revealStage(window.location.hash)
    revealLinkedStage()
    window.addEventListener("hashchange", revealLinkedStage)
    return () => window.removeEventListener("hashchange", revealLinkedStage)
  }, [])

  return <nav className="journey-route" aria-label="Etapas de una colaboración" onClick={(event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = (event.target as Element).closest("a")
    if (link) revealStage(link.hash)
  }}>{children}</nav>
}
