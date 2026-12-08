"use client"

import Script from "next/script"
import { useEffect, useRef } from "react"

type Turnstile = {
  render: (node: HTMLElement, options: { sitekey: string; theme: string; language: string; size: string }) => string
  remove: (id: string) => void
  reset: (id: string) => void
}
const browser = () => (window as Window & { turnstile?: Turnstile }).turnstile

export function TurnstileField({ submission }: { submission: unknown }) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  const wrapper = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (widget.current !== null) browser()?.remove(widget.current)
      widget.current = null
    }
  }, [])

  useEffect(() => {
    if (submission && widget.current !== null) browser()?.reset(widget.current)
  }, [submission])

  if (!siteKey) return null
  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={() => {
      const turnstile = browser()
      if (widget.current === null && wrapper.current && turnstile) {
        widget.current = turnstile.render(wrapper.current, { sitekey: siteKey, theme: "light", language: "es", size: "flexible" })
      }
    }} />
    <div ref={wrapper} />
  </>
}
