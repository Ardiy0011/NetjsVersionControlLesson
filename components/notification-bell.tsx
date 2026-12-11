"use client"

import { useEffect, useRef, useState } from "react"
import { Bell, Inbox } from "lucide-react"
import { cn } from "@/lib/utils"
import { NotificationDetailModal } from "@/components/notification-detail-modal"
import {
  timeAgo,
  useNotificationCenter,
  type NotificationTone,
} from "@/lib/notifications-store"

const toneDot: Record<NotificationTone, string> = {
  info: "bg-link",
  success: "bg-success",
  warning: "bg-warning",
  alert: "bg-alert",
}

/**
 * Header notifications — mirrors SibaLegal's bell + dropdown, but the panel grows
 * from the TOP-RIGHT (origin-top-right + right-0). Tokenized so it re-skins with
 * the theme; closes on click-away and Escape.
 *
 * Clicking a row opens the reader rather than navigating. Following the link is
 * one thing you might want to do with a notification, and the previous behaviour
 * made it the only one — a message with no linkPath simply vanished on click,
 * unread body and all. The reader shows the whole message, marks it seen, and
 * offers the link as an action if there is one.
 */
export function NotificationBell() {
  const { items, unreadCount, ready, markRead, markAllRead } = useNotificationCenter()
  const [open, setOpen] = useState(false)
  /** The notification the reader opened on; null when the reader is closed. */
  const [readingId, setReadingId] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className="text-ink-muted hover:bg-surface-high relative grid size-9 place-items-center rounded-md transition-colors duration-200"
      >
        <Bell className="size-[18px]" />
        {/* Hidden until the feed has answered — a badge that appears and then
            corrects itself reads as a bug. */}
        {ready && unreadCount > 0 && (
          <span className="bg-alert absolute top-1 right-1 grid min-w-4 place-items-center rounded-full px-1 text-[9px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="glass animate-dropdown border-outline/70 absolute top-[calc(100%+8px)] right-0 z-50 w-80 origin-top-right overflow-hidden rounded-lg border">
          <div className="border-outline/50 flex items-center justify-between border-b px-4 py-2.5">
            <span className="text-ink text-sm font-bold">Notifications</span>
            {unreadCount > 0 ? (
              <button
                onClick={() => void markAllRead()}
                className="text-link text-xs font-semibold hover:underline"
              >
                Mark all read
              </button>
            ) : (
              <span className="text-ink-muted text-xs">{items.length} recent</span>
            )}
          </div>

          <div className="no-scrollbar max-h-80 overflow-y-auto">
            {!ready ? (
              <div className="flex flex-col gap-3 px-4 py-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <span className="bg-ink-muted/20 mt-1.5 size-2 shrink-0 rounded-full" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="bg-ink-muted/15 h-3 w-3/4 rounded" />
                      <div className="bg-ink-muted/10 h-2.5 w-full rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                <Inbox size={22} className="text-ink-muted" />
                <span className="text-ink-muted text-sm">You&apos;re all caught up.</span>
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    // The reader marks it seen — doing it here as well would
                    // double-count the read and race the modal's own call.
                    setReadingId(n.id)
                    setOpen(false)
                  }}
                  className={cn(
                    "hover:bg-surface-high flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition-colors duration-200",
                    !n.isRead && "bg-primary/[0.04]",
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      toneDot[n.tone],
                      n.isRead && "opacity-30",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-ink block text-sm",
                          n.isRead ? "font-medium" : "font-semibold",
                        )}
                      >
                        {n.title}
                      </span>
                      <span className="text-ink-muted shrink-0 text-[10px]">
                        {timeAgo(n.createdAt)}
                      </span>
                    </span>
                    {n.body && (
                      <span className="text-ink-muted mt-0.5 block truncate text-xs">{n.body}</span>
                    )}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {readingId && (
        <NotificationDetailModal
          items={items}
          startId={readingId}
          onClose={() => setReadingId(null)}
          onSeen={(id) => void markRead(id)}
        />
      )}
    </div>
  )
}
