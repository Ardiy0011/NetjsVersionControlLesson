"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Pin,
  TriangleAlert,
  X,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { asset } from "@/services/service"
import {
  fullTimestamp,
  type AppNotification,
  type NotificationTone,
} from "@/lib/notifications-store"

/**
 * Tone treatments. Solid accents from the existing token set — the modal never
 * introduces a colour of its own.
 */
const TONE: Record<
  NotificationTone,
  { Icon: typeof Info; chip: string; label: string; accent: string }
> = {
  info: { Icon: Info, chip: "bg-link", label: "Update", accent: "text-link" },
  success: { Icon: CheckCircle2, chip: "bg-success", label: "Good news", accent: "text-success" },
  warning: { Icon: TriangleAlert, chip: "bg-warning", label: "Heads up", accent: "text-warning" },
  alert: { Icon: AlertTriangle, chip: "bg-alert", label: "Important", accent: "text-alert" },
}

/** Horizontal travel, in px, before a drag counts as a swipe rather than a tap. */
const SWIPE_THRESHOLD = 56

/**
 * The notification reader — a modal over the portal, in the same visual language
 * as the app detail modal, with the whole feed behind it.
 *
 * Opening a card marks it seen, which is the point: there is no "mark as read"
 * button because reading it IS the acknowledgement. That fires for every card
 * you land on, including the ones you swipe past, so a stack cleared by swiping
 * leaves nothing behind in the badge.
 *
 * Navigation is deliberately over-served — arrows, keyboard, and a drag — because
 * the same component is the desktop reader and the touch one. The drag is a
 * pointer handler rather than a touch handler so a trackpad or a mouse can swipe
 * too, and it only ever completes on a HORIZONTAL gesture: a vertical drag is the
 * user scrolling the message, and hijacking that would make long notifications
 * unreadable.
 */
export function NotificationDetailModal({
  items,
  startId,
  onClose,
  onSeen,
}: {
  /** The feed, in display order. Navigation moves through this list. */
  items: AppNotification[]
  /** Which one to open on. */
  startId: string
  onClose: () => void
  /** Called for every card the reader lands on, including the first. */
  onSeen: (id: string) => void
}) {
  const startIndex = Math.max(
    0,
    items.findIndex((n) => n.id === startId),
  )
  const [index, setIndex] = useState(startIndex)
  /** Live drag offset in px. Null when no drag is in progress. */
  const [drag, setDrag] = useState<number | null>(null)
  /** Which way the last change moved, so the incoming card enters from that side. */
  const [direction, setDirection] = useState<1 | -1>(1)

  const dragStart = useRef<{ x: number; y: number } | null>(null)
  /** Set once a gesture has been judged horizontal; a vertical one is abandoned. */
  const dragAxis = useRef<"x" | "y" | null>(null)

  const current = items[index]
  const hasPrev = index > 0
  const hasNext = index < items.length - 1

  const go = useCallback(
    (delta: 1 | -1) => {
      setIndex((i) => {
        const next = i + delta
        if (next < 0 || next > items.length - 1) return i
        setDirection(delta)
        return next
      })
    },
    [items.length],
  )

  // Landing on a card is what marks it seen — mounting the modal counts as
  // landing on the first one. Keyed on the id rather than the index so
  // re-ordering the feed underneath us cannot mark the wrong message.
  useEffect(() => {
    if (!current) return
    onSeen(current.id)
  }, [current, onSeen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (e.key === "ArrowRight") go(1)
      if (e.key === "ArrowLeft") go(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [go, onClose])

  // The feed can empty underneath the modal (another tab marking everything
  // read, a refresh dropping an expired message). Close rather than render a
  // frame of nothing.
  useEffect(() => {
    if (items.length === 0) onClose()
  }, [items.length, onClose])

  if (!current) return null

  const tone = TONE[current.tone]

  const onPointerDown = (e: React.PointerEvent) => {
    // Ignore drags that begin on a control — a click on the CTA must not be
    // reinterpreted as a swipe just because the pointer moved a few pixels.
    if ((e.target as HTMLElement).closest("a,button")) return
    dragStart.current = { x: e.clientX, y: e.clientY }
    dragAxis.current = null
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragStart.current) return
    const dx = e.clientX - dragStart.current.x
    const dy = e.clientY - dragStart.current.y

    // Decide the axis once, on the first meaningful movement, and stick to it.
    // Re-deciding every frame makes a diagonal drag flicker between scrolling
    // the body and dragging the card.
    if (dragAxis.current === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      dragAxis.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y"
    }
    if (dragAxis.current !== "x") return

    // Resist dragging toward an edge there is nothing beyond, so the gesture
    // tells you you are at the end instead of silently doing nothing.
    const atEdge = (dx > 0 && !hasPrev) || (dx < 0 && !hasNext)
    setDrag(atEdge ? dx * 0.25 : dx)
  }

  const endDrag = () => {
    const offset = drag
    dragStart.current = null
    dragAxis.current = null
    setDrag(null)

    if (offset === null) return
    if (offset <= -SWIPE_THRESHOLD && hasNext) go(1)
    else if (offset >= SWIPE_THRESHOLD && hasPrev) go(-1)
  }

  return (
    <div
      className="bg-ink/40 animate-fade-in fixed inset-0 z-[60] grid place-items-center p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Notification"
    >
      {/* Previous — outside the card on wide screens so it never covers content. */}
      <button
        onClick={(e) => {
          e.stopPropagation()
          go(-1)
        }}
        disabled={!hasPrev}
        aria-label="Previous notification"
        className="glass border-outline/60 text-ink hover:bg-surface-high absolute left-4 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full border transition-colors duration-200 disabled:pointer-events-none disabled:opacity-0 md:grid"
      >
        <ChevronLeft className="size-5" />
      </button>

      <div
        className={cn(
          "bg-surface-lowest border-outline/60 animate-pop w-full max-w-2xl touch-pan-y overflow-hidden rounded-2xl border shadow-[0_28px_80px_-28px_rgba(15,23,35,0.55)]",
          // No transition while dragging: the card must track the pointer
          // exactly, and easing it makes the gesture feel like it is lagging.
          drag === null && "transition-transform duration-200 ease-[var(--fluent-curve-decelerate)]",
        )}
        style={drag !== null ? { transform: `translateX(${drag}px)` } : undefined}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
      >
        {/* Keyed on the id so React remounts the whole card on a move, which is
            what restarts the enter animation. `direction` picks which side it
            comes from, so forward and back are visibly different. */}
        <div key={current.id} className={direction > 0 ? "animate-card-in-right" : "animate-card-in-left"}>
        {/* Artwork band, when the message has one. */}
        {current.imageUrl && (
          <div className="bg-surface-high relative h-40 w-full sm:h-48">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={asset(current.imageUrl)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
            />
          </div>
        )}

        <div className="border-outline/50 flex items-start gap-3 border-b p-5">
          <span
            className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-white", tone.chip)}
          >
            <tone.Icon className="size-[18px]" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className={cn("text-[11px] font-semibold tracking-wide uppercase", tone.accent)}
              >
                {tone.label}
              </span>
              {current.isPinned && (
                <span className="text-ink-muted inline-flex items-center gap-1 text-[10px] font-medium">
                  <Pin className="size-3" />
                  Pinned
                </span>
              )}
            </div>
            <h2 className="text-ink mt-0.5 text-lg font-semibold">{current.title}</h2>
            <p className="text-ink-muted mt-1 text-xs">{fullTimestamp(current.createdAt)}</p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-9 shrink-0 place-items-center rounded-md transition-colors duration-200"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="max-h-[45vh] overflow-y-auto p-6">
          {/* whitespace-pre-line, not dangerouslySetInnerHTML: the body is plain
              text by design (see the Notification entity), and paragraph breaks
              the author typed are the only formatting it carries. */}
          <p className="text-ink/90 text-[0.95rem] leading-relaxed whitespace-pre-line">
            {current.body}
          </p>

          {current.linkPath && (
            <Link
              href={current.linkPath}
              onClick={onClose}
              className="btn-siba-primary mt-5 inline-flex h-9 items-center gap-1.5 px-4 text-sm font-semibold text-white"
            >
              {current.linkLabel || "Open"}
              <ArrowRight className="size-4" />
            </Link>
          )}
        </div>

        {/* Footer — position in the stack, and the touch-reachable controls. */}
        <div className="border-outline/50 bg-surface-low flex items-center justify-between gap-3 border-t px-4 py-2.5">
          <button
            onClick={() => go(-1)}
            disabled={!hasPrev}
            className="text-ink-muted hover:text-ink hover:bg-surface-high inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors duration-200 disabled:pointer-events-none disabled:opacity-40 md:hidden"
          >
            <ChevronLeft className="size-4" />
            Previous
          </button>

          <div className="flex items-center gap-1.5">
            {/* One dot per message, capped — a user with thirty unread does not
                need thirty dots, and the counter beside them is the real answer. */}
            {items.length > 1 && items.length <= 12 && (
              <div className="flex items-center gap-1">
                {items.map((n, i) => (
                  <span
                    key={n.id}
                    className={cn(
                      "size-1.5 rounded-full transition-colors duration-200",
                      i === index ? "bg-link" : "bg-ink-muted/30",
                    )}
                  />
                ))}
              </div>
            )}
            <span className="text-ink-muted text-[11px] tabular-nums">
              {index + 1} of {items.length}
            </span>
          </div>

          <button
            onClick={() => go(1)}
            disabled={!hasNext}
            className="text-ink-muted hover:text-ink hover:bg-surface-high inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors duration-200 disabled:pointer-events-none disabled:opacity-40 md:hidden"
          >
            Next
            <ChevronRight className="size-4" />
          </button>

          <span className="text-ink-muted hidden text-[11px] md:block">
            Swipe or use ← → to move between notifications
          </span>
        </div>
        </div>
      </div>

      {/* Next */}
      <button
        onClick={(e) => {
          e.stopPropagation()
          go(1)
        }}
        disabled={!hasNext}
        aria-label="Next notification"
        className="glass border-outline/60 text-ink hover:bg-surface-high absolute right-4 top-1/2 hidden size-10 -translate-y-1/2 place-items-center rounded-full border transition-colors duration-200 disabled:pointer-events-none disabled:opacity-0 md:grid"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  )
}
