"use client"

import Link from "next/link"
import type { ReactNode } from "react"

// Back buttons are parked, not deleted — see the commented-out <BackButton/>
// below and components/back-button.tsx.
// import { BackButton } from "@/components/back-button"

interface LegalLayoutProps {
  title: string
  version: string
  effectiveDate: string
  children: ReactNode
  /**
   * Route prefix the sibling links point at: "" for the public, signed-out
   * copies and "/apps" for the ones rendered inside the app shell. Keeps you on
   * whichever side of the shell you started on.
   */
  base?: string
  /**
   * Rendered inside the app shell's content area (the /apps/* copies) — drop the
   * standalone chrome: no full-height textured canvas and no brand bar, because
   * the sidebar and app bar already provide both.
   */
  embedded?: boolean
}

/**
 * Shared chrome for the legal pages — a centred, readable measure with a
 * version/effective stamp, mirroring SibaLegal's editorial typography.
 *
 * Two hosts, one body: the public routes (reachable signed-out from the signup
 * and registration forms) carry their own minimal brand bar, while the /apps/*
 * copies drop it and sit in the content area next to the sidebar.
 */
export function LegalLayout({
  title,
  version,
  effectiveDate,
  children,
  base = "",
  embedded = false,
}: LegalLayoutProps) {
  const body = (
    /* The measure. Wider than the 720px SibaLegal/floodbuddy column: this prose
       is left-aligned in a wide content area, where a narrow column reads as a
       cramped strip rather than an editorial one. */
    <main className={embedded ? "max-w-[1120px]" : "mx-auto max-w-[1120px] px-6 pt-8 pb-20"}>
      <div className="border-outline/60 mb-8 border-b pb-6">
        {/* <BackButton fallbackHref={base || "/"} className="mb-4" /> */}
        <h1 className="font-display text-ink text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="text-ink-muted mt-2 text-sm">
          Version {version} · Effective {effectiveDate}
        </p>
        <hr className="gold-rule mt-5 w-24" />
      </div>

      {/* Editorial body: 1.7 line-height, tonal headings, no hard dividers. */}
      <article
        className="text-ink/90 text-[0.95rem] leading-[1.7]
          [&_a]:text-link [&_a]:font-medium [&_a:hover]:underline
          [&_h2]:font-display [&_h2]:text-ink [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-[1.1rem] [&_h2]:font-semibold
          [&_li]:mb-1.5
          [&_p]:mb-3
          [&_strong]:text-ink [&_strong]:font-semibold
          [&_ul]:mb-4 [&_ul]:ml-5 [&_ul]:list-disc"
      >
        {children}
      </article>

      <footer className="border-outline/60 text-ink-muted mt-12 flex items-center justify-center gap-3 border-t pt-6 text-sm">
        <Link href={`${base}/terms-of-service`} className="hover:text-link transition-colors duration-200">
          Terms of Service
        </Link>
        <span aria-hidden>·</span>
        <Link href={`${base}/privacy-policy`} className="hover:text-link transition-colors duration-200">
          Privacy Policy
        </Link>
      </footer>
    </main>
  )

  if (embedded) return body

  return (
    <div className="app-textured min-h-screen">
      <header className="glass sticky top-0 z-10 w-full px-6 py-4">
        <div className="mx-auto flex max-w-[1120px] items-center">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="font-display text-ink text-base font-semibold tracking-tight">
              Siba<span className="text-link">Apps</span>
            </span>
          </Link>
        </div>
      </header>
      {body}
    </div>
  )
}

/** Italic closing disclaimer used at the foot of each legal document. */
export function LegalNote({ children }: { children: ReactNode }) {
  return (
    <p className="border-outline/60 text-ink-muted mt-8 border-t pt-4 text-sm italic">{children}</p>
  )
}
