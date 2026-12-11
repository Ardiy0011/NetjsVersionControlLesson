"use client"

import { ROUTES } from "@/services/service"

/**
 * Service health, as the customer's status page reads it.
 *
 * Everything here is the BFF's output verbatim — the composition, the tenant
 * scoping and the translation out of the platform's internal vocabulary all
 * happen server-side in `app/api/service-health/route.ts`. This file only types
 * the answer and formats timestamps.
 */

export type ServiceStatus = "operational" | "degraded" | "unavailable" | "unknown"

export type HealthComponentView = {
  name: string
  status: ServiceStatus
  /** One short line, present only on a component that is not healthy. */
  detail: string | null
}

export type AppHealthView = {
  id: string
  title: string
  iconUrl: string | null
  status: ServiceStatus
  detail: string | null
  /** ISO. When the platform last checked — null when all we have is a boolean. */
  checkedAt: string | null
  components: HealthComponentView[]
  /**
   * Whether a real health report backed this row, or only the card's online
   * flag. Drives whether the row is allowed to claim a check time.
   */
  detailed: boolean
}

export type PlatformHealthView = {
  name: string
  status: ServiceStatus
  detail: string | null
  checkedAt: string | null
  responseTimeMs: number | null
  components: HealthComponentView[]
}

export type ServiceHealth = {
  overall: ServiceStatus
  /** The subscribed-apps lookup failed, as opposed to returning none. */
  applicationsUnavailable: boolean
  applications: AppHealthView[]
  platform: PlatformHealthView
  /** ISO. When we asked — not when the checks ran. */
  asOf: string
}

/**
 * Fetch the whole board. Returns null on any failure: a status page that cannot
 * reach its own server has nothing honest to render, and the caller says so
 * rather than showing a stale or invented green.
 */
export async function fetchServiceHealth(
  organizationId?: string | null,
): Promise<ServiceHealth | null> {
  try {
    const url = organizationId
      ? `${ROUTES.serviceHealth}?organizationId=${encodeURIComponent(organizationId)}`
      : ROUTES.serviceHealth
    const res = await fetch(url, { headers: { "Content-Type": "application/json" } })
    const json = await res.json().catch(() => null)
    if (!json?.state || !json.data) return null
    return json.data as ServiceHealth
  } catch {
    return null
  }
}

/**
 * "just now" / "4 minutes ago" / "2 hours ago", falling back to a date once the
 * relative form stops being useful.
 *
 * Client-side only, and only ever called with data fetched after mount — a
 * relative time rendered on the server and again in the browser is a hydration
 * mismatch waiting to happen.
 */
export function timeAgo(iso: string | null | undefined): string | null {
  if (!iso) return null
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return null

  const seconds = Math.round((Date.now() - then) / 1000)
  // Small negative drift between our clock and the service's is normal and is
  // not worth showing as "in 4 seconds".
  if (seconds < 45) return "just now"
  if (seconds < 90) return "a minute ago"

  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} minutes ago`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`

  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

/** Wall-clock time, for the "as of" line where a relative form reads oddly. */
export function clockTime(iso: string | null | undefined): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
}
