"use client"

import { atom, useAtom } from "jotai"
import { useCallback, useEffect } from "react"

import { SUB } from "@/services/service"

/**
 * The portal's notification centre, backed by the subscription service's
 * NotificationController.
 *
 * Read state lives on the SERVER, not in this atom — one row per (message, user)
 * in NotificationReceipt. The atom is a cache of what the server last said, so a
 * user who reads a notification on their laptop does not find it unread on their
 * phone. Optimistic updates are applied locally and then confirmed; a failed
 * confirmation is deliberately NOT rolled back (see `markRead`).
 */

export type NotificationTone = "info" | "success" | "warning" | "alert"

/** Server-side `NotificationSeverity`. Numeric on the wire, named here. */
const TONE_BY_SEVERITY: Record<number, NotificationTone> = {
  1: "info",
  2: "success",
  3: "warning",
  4: "alert",
}

export interface AppNotification {
  id: string
  title: string
  /** The full message. The bell truncates it; the detail modal shows all of it. */
  body?: string
  tone: NotificationTone
  isRead: boolean
  /** ISO timestamp — when it was published, not when it was written. */
  createdAt: string
  /** Optional in-app route the detail modal offers as its action. */
  linkPath?: string
  /** Button text for `linkPath`. Defaulted by the UI when absent. */
  linkLabel?: string
  /** Optional artwork across the top of the detail modal. */
  imageUrl?: string
  /** Pinned messages sort above everything else, however old they are. */
  isPinned: boolean
}

interface FeedState {
  items: AppNotification[]
  unreadCount: number
  /** False until the first fetch settles — the bell hides its badge until then. */
  ready: boolean
}

function mapNotification(n: Record<string, unknown>): AppNotification {
  return {
    id: String(n.id),
    title: String(n.title ?? ""),
    body: (n.body as string) || undefined,
    tone: TONE_BY_SEVERITY[Number(n.severity)] ?? "info",
    isRead: n.isRead === true,
    createdAt: String(n.publishAt ?? n.createdDate ?? ""),
    linkPath: (n.linkPath as string) || undefined,
    linkLabel: (n.linkLabel as string) || undefined,
    imageUrl: (n.imageUrl as string) || undefined,
    isPinned: n.isPinned === true,
  }
}

const feedAtom = atom<FeedState>({ items: [], unreadCount: 0, ready: false })

/** The caller's visible notifications with their own read state. Empty on failure. */
async function fetchFeed(): Promise<{ items: AppNotification[]; unreadCount: number }> {
  try {
    const res = await fetch(`${SUB}api/notification/feed`, {
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !json.data) return { items: [], unreadCount: 0 }
    const raw = Array.isArray(json.data.items) ? json.data.items : []
    return {
      items: (raw as Record<string, unknown>[]).map(mapNotification),
      unreadCount: Number(json.data.unreadCount) || 0,
    }
  } catch {
    return { items: [], unreadCount: 0 }
  }
}

/**
 * The notification centre.
 *
 * Fetches once per mount of the first consumer. The bell and the detail modal
 * share one atom, so opening a notification in the modal updates the badge
 * without a second round trip.
 */
export function useNotificationCenter() {
  const [feed, setFeed] = useAtom(feedAtom)

  const refresh = useCallback(async () => {
    const { items, unreadCount } = await fetchFeed()
    setFeed({ items, unreadCount, ready: true })
  }, [setFeed])

  useEffect(() => {
    if (feed.ready) return
    void refresh()
  }, [feed.ready, refresh])

  /**
   * Mark one message read.
   *
   * Optimistic, and NOT rolled back if the server call fails. The alternative —
   * a notification that flicks back to unread a second after you opened it —
   * is worse than a badge that is briefly one too low, and the next refresh
   * corrects it from the server anyway.
   */
  const markRead = useCallback(
    async (id: string) => {
      let wasUnread = false

      setFeed((prev) => {
        const target = prev.items.find((n) => n.id === id)
        if (!target || target.isRead) return prev
        wasUnread = true
        return {
          ...prev,
          items: prev.items.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
          unreadCount: Math.max(0, prev.unreadCount - 1),
        }
      })

      if (!wasUnread) return

      try {
        await fetch(`${SUB}api/notification/${id}/seen`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        })
      } catch {
        /* the next refresh reconciles */
      }
    },
    [setFeed],
  )

  const markAllRead = useCallback(async () => {
    setFeed((prev) => ({
      ...prev,
      items: prev.items.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }))

    try {
      await fetch(`${SUB}api/notification/seen-all`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
    } catch {
      /* the next refresh reconciles */
    }
  }, [setFeed])

  return {
    items: feed.items,
    unreadCount: feed.unreadCount,
    ready: feed.ready,
    markRead,
    markAllRead,
    refresh,
  }
}

/**
 * Short date label for a notification row.
 *
 * Deliberately a date rather than "3 hours ago": a relative label has to be
 * computed against the current clock, which differs between the server render
 * and the client hydration and produces a mismatch warning for every row.
 */
export function timeAgo(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

/** Long form for the detail modal, where there is room to be precise. */
export function fullTimestamp(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}
