"use client"

/**
 * Subscribe intent — remembers which app the user was purchasing when the flow
 * detoured them (e.g. through organization registration). The congrats page
 * reads it to send them straight back to complete the purchase.
 *
 * sessionStorage on purpose: the intent is meaningful within this visit only.
 */

export interface SubscribeIntent {
  appId: string
  appTitle: string
  /** Optional deep-linked plan the user had picked. */
  planId?: string
  /** When the user clicked Subscribe (epoch ms) — used for "a moment ago" copy. */
  clickedAt: number
}

const KEY = "subscribe-intent"

export function saveSubscribeIntent(intent: Omit<SubscribeIntent, "clickedAt">): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...intent, clickedAt: Date.now() }))
  } catch {
    /* storage unavailable — the flow still works, just without the reminder */
  }
}

export function loadSubscribeIntent(): SubscribeIntent | null {
  try {
    const raw = window.sessionStorage.getItem(KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as SubscribeIntent
    if (!v?.appId || !v?.appTitle) return null
    return v
  } catch {
    return null
  }
}

export function clearSubscribeIntent(): void {
  try {
    window.sessionStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

/** "just now" / "5 minutes ago" — the congrats page's reminder copy. */
export function agoLabel(epochMs: number): string {
  const mins = Math.max(0, Math.round((Date.now() - epochMs) / 60000))
  if (mins < 1) return "just now"
  if (mins === 1) return "a minute ago"
  if (mins < 60) return `${mins} minutes ago`
  const hours = Math.round(mins / 60)
  return hours === 1 ? "an hour ago" : `${hours} hours ago`
}
