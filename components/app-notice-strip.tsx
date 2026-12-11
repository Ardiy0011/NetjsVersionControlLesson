"use client"

import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * One rotating strip for every "something needs your attention" notice on a
 * page, instead of a stack of full-width blocks.
 *
 * WHY: My Apps grew five of those blocks — renewal due, term ending, awaiting
 * first payment, workspace being set up, setup failed. Each is a rounded panel
 * with a title, a paragraph and a button, and they are additive: an
 * organization with applications in a few different states could push its own
 * app cards most of a screen down the page. The cards are what the page is FOR,
 * and the notices were burying them.
 *
 * This is the same idiom the announcement banner already uses — a single slot
 * that rotates, with dots showing how many there are — so the fix is a pattern
 * the product already has rather than a new invention. Height is constant: one
 * notice and eight notices occupy exactly the same space.
 *
 * NOT DISMISSIBLE, deliberately, which is where it parts company with the
 * announcement strip. That one is marketing and closing it means "I'm not
 * interested"; these are states the customer has to act on — an expired
 * subscription does not stop mattering because it was waved away, and a
 * permanent dismissal would hide the reason their application stopped opening.
 * Rotation is paused on hover and the dots are clickable, so nothing scrolls
 * past before it can be read or clicked.
 */

export type NoticeTone = "warning" | "alert" | "info"

export interface AppNotice {
  id: string
  tone: NoticeTone
  Icon: LucideIcon
  /** One line. Truncates — put the essential noun and verb first. */
  text: string
  /** The sentence under it. Shown on wide screens, and as the hover title. */
  detail?: string
  /**
   * A link, or a click handler when the action has work to do first (raising
   * a renewal invoice before checkout). `busy` disables it while that runs.
   */
  action?: { label: string; href?: string; onClick?: () => void; busy?: boolean }
  /** Anything extra that must stay interactive (a support reference chip). */
  extra?: ReactNode
  /** How long this one holds the slot before the next. */
  dwellMs?: number
}

const TONE: Record<NoticeTone, { chip: string; border: string; surface: string }> = {
  warning: {
    chip: "bg-warning/15 text-warning",
    border: "border-warning/40",
    surface: "bg-warning/5",
  },
  alert: { chip: "bg-alert/15 text-alert", border: "border-alert/40", surface: "bg-alert/5" },
  info: { chip: "bg-link/10 text-link", border: "border-outline/70", surface: "bg-surface-lowest" },
}

const DEFAULT_DWELL = 7000

function Dots({
  count,
  index,
  onPick,
}: {
  count: number
  index: number
  onPick: (i: number) => void
}) {
  if (count <= 1) return null
  return (
    <div className="flex shrink-0 items-center gap-1">
      {Array.from({ length: count }).map((_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onPick(i)}
          aria-label={`Notice ${i + 1} of ${count}`}
          aria-current={i === index}
          className={cn(
            "size-1.5 rounded-full transition-colors duration-300",
            i === index ? "bg-ink" : "bg-ink-muted/30 hover:bg-ink-muted/60",
          )}
        />
      ))}
    </div>
  )
}

export function AppNoticeStrip({ notices }: { notices: AppNotice[] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  // The list shrinks as things are resolved (a renewal is paid, provisioning
  // finishes). Landing past the end would blank the strip, so clamp instead.
  useEffect(() => {
    if (index >= notices.length) setIndex(0)
  }, [notices.length, index])

  useEffect(() => {
    if (paused || notices.length <= 1) return
    const dwell = notices[index]?.dwellMs ?? DEFAULT_DWELL
    const t = setTimeout(() => setIndex((i) => (i + 1) % notices.length), dwell)
    return () => clearTimeout(t)
  }, [paused, notices, index])

  if (notices.length === 0) return null

  const notice = notices[index] ?? notices[0]
  const tone = TONE[notice.tone]

  return (
    <div
      className={cn(
        "mb-6 flex items-center gap-3 rounded-xl border px-4 py-3",
        tone.border,
        tone.surface,
      )}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      // Announced as a live region: the strip changes under the reader, and a
      // renewal notice rotating in silently would never be heard.
      role="status"
      aria-live="polite"
    >
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", tone.chip)}>
        <notice.Icon className="size-4.5" />
      </span>

      <div className="min-w-0 flex-1" title={notice.detail}>
        <p className="text-ink truncate text-sm font-medium">{notice.text}</p>
        {notice.detail && (
          <p className="text-ink-muted hidden truncate text-xs leading-relaxed lg:block">
            {notice.detail}
          </p>
        )}
      </div>

      {notice.extra}

      {notice.action &&
        (() => {
          const className = cn(
            "hidden h-8 shrink-0 items-center rounded-md px-3 text-xs font-semibold transition-colors duration-200 sm:inline-flex",
            notice.tone === "info"
              ? "border-outline text-ink hover:bg-surface-high border"
              : "btn-siba-primary border-0 text-white",
          )
          return notice.action.onClick ? (
            <button
              type="button"
              onClick={notice.action.onClick}
              disabled={notice.action.busy}
              aria-busy={notice.action.busy}
              className={cn(className, "disabled:opacity-70")}
            >
              {notice.action.label}
            </button>
          ) : (
            <Link href={notice.action.href ?? "#"} className={className}>
              {notice.action.label}
            </Link>
          )
        })()}

      <Dots count={notices.length} index={index} onPick={setIndex} />
    </div>
  )
}
