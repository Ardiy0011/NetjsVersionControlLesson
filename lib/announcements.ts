"use client"

import { SUB } from "@/services/service"

/**
 * The portal's banner strip, served by the subscription service's
 * AnnouncementController and authored in the admin console.
 *
 * This file used to hold a hard-coded array. It doesn't any more, and there is
 * deliberately NO fallback list: a fallback would mean a service outage quietly
 * showed stale marketing copy that nobody could take down, which is worse than
 * showing no banner at all.
 */

export type AnnouncementTone = "brand" | "info" | "gold" | "success"

/** Which layout the strip draws. Mirrors the server's `BannerTemplate`. */
export type AnnouncementTemplate = "compact" | "feature" | "spotlight"

/** Server-side `BannerTone`. Numeric on the wire, named here. */
const TONE_BY_VALUE: Record<number, AnnouncementTone> = {
  1: "brand",
  2: "info",
  3: "gold",
  4: "success",
}

/** Server-side `BannerTemplate`. */
const TEMPLATE_BY_VALUE: Record<number, AnnouncementTemplate> = {
  1: "compact",
  2: "feature",
  3: "spotlight",
}

export interface Announcement {
  id: string
  /** Short headline / message. */
  text: string
  /** Secondary line. Rendered by the feature and spotlight templates only. */
  detail?: string
  cta: string
  href: string
  tone: AnnouncementTone
  template: AnnouncementTemplate
  /** Artwork for the feature and spotlight templates. */
  image?: string
  /** How long this banner holds the slot before the strip rotates, in ms. */
  dwellMs: number
}

function mapAnnouncement(a: Record<string, unknown>): Announcement {
  const template = TEMPLATE_BY_VALUE[Number(a.template)] ?? "compact"
  const image = (a.imageUrl as string) || undefined

  return {
    id: String(a.id),
    text: String(a.text ?? ""),
    detail: (a.detail as string) || undefined,
    cta: String(a.cta ?? "Open"),
    href: String(a.href ?? "/apps"),
    tone: TONE_BY_VALUE[Number(a.tone)] ?? "brand",
    // An image template with no image has nowhere to put the artwork panel and
    // renders as a lopsided card, so it degrades to the layout that fits what
    // the banner actually has.
    template: template !== "compact" && !image ? "compact" : template,
    image,
    // Clamped to the server's own range, so a bad row cannot freeze the
    // rotation on one banner or flicker through them faster than they can read.
    dwellMs: Math.min(120, Math.max(3, Number(a.displaySeconds) || 9)) * 1000,
  }
}

/**
 * The banners live for this caller right now, in rotation order.
 *
 * Whether a banner is live is decided by the SERVER against its own clock — see
 * AnnouncementController.GetActiveAsync. Nothing here re-checks the schedule.
 */
export async function fetchAnnouncements(): Promise<Announcement[]> {
  try {
    const res = await fetch(`${SUB}api/announcement/active`, {
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return []
    return (json.data as Record<string, unknown>[]).map(mapAnnouncement)
  } catch {
    return []
  }
}
