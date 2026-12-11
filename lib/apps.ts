"use client"

import { ROUTES } from "@/services/service"
import { SUB as SUB_PROXY } from "@/services/service"

/**
 * App catalog + launch helpers (through the BFF proxy).
 *
 * Cards are display-only: they carry no launch URL. When the user opens an app
 * we ask the server to resolve the destination for that single id and redirect —
 * so the browser never holds a list of launchable URLs (intentional-redirect
 * safety). See the subscription service's ApplicationCardDto / launch endpoint.
 */

const SUB = () => SUB_PROXY

export type AppAudience = "Individual" | "Organization" | "Both"

export type AppCard = {
  id: string
  title: string
  description?: string | null
  /** Short icon KEY (mapped to a Tabler icon) — never an image reference. */
  icon?: string | null
  /** The app's small logo image (backend `IconUrl`) — the badge on the card. */
  iconUrl?: string | null
  /** The larger cover image (backend `ImageUrl`) — the card's media band. */
  imageUrl?: string | null
  audience: AppAudience
  displayOrder?: number
  /**
   * Is the app answering its health endpoint right now?
   *
   * False means the platform's health poller has seen it fail repeatedly and gated it. The card
   * still renders — a paid-for app that vanishes reads as a lost purchase — but it won't open.
   *
   * Defaults to true when the field is absent, so an older backend (or any response that predates
   * the field) can't accidentally black out the store.
   */
  online?: boolean

  /* ---- Seat state (My Apps only) ----

     "My organization subscribes to this" and "I may open it" stopped being the same
     statement once seats became assignable. A member without a seat still SEES the
     card — same reasoning as `online` above — but it is locked and offers Request
     access instead of opening. */

  /** Sold per seat, so a seat is needed. False for flat-rate apps. */
  seatRequired?: boolean
  /** Whether this user holds one. Always true when no seat is required. */
  hasSeat?: boolean
  /** This user's own outstanding request: "Pending", "Declined", or null. */
  seatRequestStatus?: string | null
  /** The subscription a request is raised against. */
  organizationSubscriptionId?: string | null
}

/** Whether this card is locked for the current user — subscribed, but no seat. */
export function needsSeat(app: AppCard): boolean {
  return app.seatRequired === true && app.hasSeat === false
}

export function normalizeAudience(v: unknown): AppAudience {
  // The service may serialize the enum as a string or its int (1/2/3).
  if (v === "Individual" || v === 2 || v === "2") return "Individual"
  if (v === "Organization" || v === 1 || v === "1") return "Organization"
  return "Both"
}

/**
 * Is this "icon" value actually an image (a base64 data URL or a URL) rather than
 * a short icon-key? The subscription service's ApplicationCardDto.Icon carries a
 * key OR an image reference (it's populated from Application.IconUrl), so we route
 * image-like values into `iconUrl` (rendered as <img>) and keep short keys in
 * `icon` (mapped to a Tabler icon).
 */
function looksLikeImage(v: unknown): v is string {
  return (
    typeof v === "string" &&
    (v.startsWith("data:") ||
      v.startsWith("http://") ||
      v.startsWith("https://") ||
      v.startsWith("/"))
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toCards(data: any): AppCard[] {
  if (!Array.isArray(data)) return []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return data.map((d: any) => {
    // The service now carries the small logo (iconUrl) and the larger cover
    // (imageUrl) separately. The legacy `icon` field may hold either an
    // icon KEY or an image reference — route image-likes into iconUrl.
    const rawIcon = d.icon ?? null
    const iconUrl = d.iconUrl ?? (looksLikeImage(rawIcon) ? rawIcon : null)
    const imageUrl = d.imageUrl ?? null
    const icon = looksLikeImage(rawIcon) ? null : rawIcon
    return {
      id: d.id,
      title: d.title ?? d.name ?? "Untitled",
      description: d.description ?? null,
      icon,
      iconUrl,
      imageUrl,
      audience: normalizeAudience(d.audience),
      displayOrder: d.displayOrder ?? 0,
      // Absent means "not reported", which must read as available — see AppCard.online.
      online: d.isOnline ?? true,
      // Seat state, present on My Apps only. Both default to "no seat needed" so the
      // App Store — and any response that predates these fields — renders exactly as
      // it did before rather than locking every card.
      seatRequired: d.seatRequired ?? false,
      hasSeat: d.hasSeat ?? true,
      seatRequestStatus: d.seatRequestStatus ?? null,
      organizationSubscriptionId: d.organizationSubscriptionId ?? null,
    }
  })
}

/** All available apps (App Store). */
export async function fetchStoreCards(): Promise<AppCard[] | null> {
  try {
    const res = await fetch(`${SUB()}api/application/cards`, {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return null
    return toCards(json.data)
  } catch {
    return null
  }
}

/** A single app's guarded card (looked up from the catalog). */
export async function fetchAppCard(id: string): Promise<AppCard | null> {
  const cards = await fetchStoreCards()
  return cards?.find((c) => c.id === id) ?? null
}

/** The org's subscribed apps (My Apps). */
export async function fetchMyAppCards(organizationId: string): Promise<AppCard[] | null> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/apps/by/org/${organizationId}`,
      { headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return null
    return toCards(json.data)
  } catch {
    return null
  }
}

/**
 * Resolve a card's launch URL server-side and open it in a new tab. Returns an
 * error message on failure, or null once the app is opening.
 *
 * Goes through the BFF launch route, which — besides resolving the URL — stamps
 * the `siba_ctx` handoff cookie (organization id, user id, application id) so
 * the destination app can exchange the organization id for its entitlements at
 * the subscription service.
 *
 * Must be called straight from the click handler, before any await: the tab is
 * opened synchronously so popup blockers treat it as user-initiated, then
 * pointed at the app once the URL resolves. If the browser blocks it anyway,
 * the app opens in this tab instead.
 */
export async function launchApp(id: string): Promise<string | null> {
  const tab = window.open("", "_blank")
  if (tab) tab.opener = null
  try {
    const res = await fetch(ROUTES.launch(id), {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (json?.state && json?.data?.url) {
      if (tab) tab.location.href = json.data.url
      else window.location.assign(json.data.url)
      return null
    }
    tab?.close()
    return json?.message ?? "We couldn't open that application."
  } catch {
    tab?.close()
    return "We couldn't reach the server. Please try again."
  }
}
