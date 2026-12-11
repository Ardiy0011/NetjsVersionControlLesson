"use client"

/**
 * Usage metrics for one subscribed application — what the customer's workspace
 * is actually doing, as opposed to what they are entitled to.
 *
 * ── THE ENDPOINT DOES NOT EXIST YET ──────────────────────────────────────────
 * `fetchAppMetrics` deliberately returns null. The modal reads that as "not
 * available yet" and says so, rather than rendering numbers nobody measured —
 * a metrics panel showing invented figures is worse than one showing none,
 * because a customer cannot tell the difference.
 *
 * To wire it up, replace the body of `fetchAppMetrics` with the call and map
 * the response onto `AppMetrics`. Nothing else has to change: the modal already
 * handles the loading, empty, and populated states.
 *
 * The shape below is the contract to build the endpoint against, not a guess
 * the UI depends on — every field is optional so a first version can return a
 * subset and the modal simply omits the tiles it has no number for.
 */

/**
 * Operational state of the customer's tenant for this application.
 *
 * Deliberately a small closed set rather than a free string: the UI maps each
 * value to a status colour AND an icon AND a label (colour alone is not an
 * accessible signal), so an unrecognised value has nowhere to render.
 */
export type AppHealth = "operational" | "degraded" | "down" | "unknown"

export interface AppMetrics {
  /** Overall state of the tenant. */
  health: AppHealth

  /** Seats consumed of the plan's allowance. `total` null = unlimited. */
  seats?: { used: number; total: number | null }

  /** Distinct users who signed in over the trailing 30 days. */
  activeUsers30d?: number

  /** Storage consumed by this tenant, in bytes. */
  storageBytes?: number

  /** Share of the last 30 days the tenant was reachable, 0–100. */
  uptime30d?: number

  /** ISO timestamp of the most recent user activity, if any. */
  lastActivityAt?: string

  /** ISO timestamp the figures were computed. Shown so a stale panel says so. */
  generatedAt?: string
}

/**
 * ── PREVIEW MODE — TEMPORARY, REMOVE BEFORE RELEASE ──────────────────────────
 *
 * Serves invented figures so the panel's design can be reviewed before the
 * endpoint exists. Flip to false and the panel returns to its real behaviour
 * (the honest "no measurements yet" state) with no other change.
 *
 * While this is true the modal renders a "Sample data" badge. That badge is not
 * decoration and must not be removed while this flag is on: a metrics panel is
 * exactly the kind of screen someone screenshots for a customer or a demo, and
 * nothing else on it distinguishes a made-up number from a measured one.
 */
export const METRICS_PREVIEW_MODE = true

/**
 * Small deterministic hash, so one application always previews with the SAME
 * numbers while different applications look different.
 *
 * Deterministic rather than random for two reasons: figures that reshuffle on
 * every open make the layout impossible to judge, and `Math.random()` in a
 * render path is a hydration mismatch waiting to happen.
 */
function seed(value: string): number {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

/** Invented but plausible figures for one app. Preview only. */
function sampleMetrics(appId: string): AppMetrics {
  const s = seed(appId)
  const pick = <T,>(options: T[]): T => options[s % options.length]

  const total = pick([10, 25, 50, null])
  const used = total == null ? 12 + (s % 40) : Math.max(1, Math.round(total * (0.35 + ((s % 50) / 100))))
  const now = Date.now()

  return {
    // Weighted toward healthy — a preview where every app looks broken is as
    // unrepresentative as one where nothing ever does.
    health: pick(["operational", "operational", "operational", "degraded"] as const),
    seats: { used, total },
    activeUsers30d: Math.max(1, used - (s % 4)),
    storageBytes: (120 + (s % 900)) * 1024 * 1024,
    uptime30d: Number((99 + ((s % 99) / 100)).toFixed(2)),
    lastActivityAt: new Date(now - (s % 46) * 60 * 60 * 1000).toISOString(),
    generatedAt: new Date(now - (s % 50) * 60 * 1000).toISOString(),
  }
}

/**
 * Metrics for one application in one organization.
 *
 * Returns null while the endpoint is unbuilt, and should return null on any
 * failure once it exists — the modal's "unavailable" state is the correct
 * answer to both, and a thrown error here would take the detail modal with it.
 */
export async function fetchAppMetrics(
  appId: string,
  _organizationId: string | null,
): Promise<AppMetrics | null> {
  // TODO(endpoint): GET {SUB}api/…/metrics?appId=&organizationId=
  // Map the ResponseJson<T> envelope the same way lib/plans.ts does:
  //   if (!json?.state || !json.data) return null
  if (METRICS_PREVIEW_MODE) {
    // A beat of latency so the loading state is visible in review too — it is
    // part of the design and would otherwise never be seen.
    await new Promise((resolve) => setTimeout(resolve, 450))
    return sampleMetrics(appId)
  }
  return null
}

/** Bytes as a short human label. Returns null when there is nothing to show. */
export function formatBytes(bytes?: number): string | null {
  if (bytes == null || Number.isNaN(bytes)) return null
  if (bytes < 1024) return `${bytes} B`
  const units = ["KB", "MB", "GB", "TB"]
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  // One decimal below 10 so "1.4 GB" doesn't collapse to "1 GB"; none above,
  // where the extra digit is noise.
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`
}

/** Absolute date-time label. Relative labels would differ server vs client. */
export function formatMoment(iso?: string): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}
