import "server-only"
import { SUBSCRIPTION_SERVICE_URL } from "@/lib/bff/config"

/**
 * Server-side provisioning lookups.
 *
 * The subscription service exposes provisioning one subscription at a time and,
 * deliberately, has no bulk customer-facing endpoint — the per-subscription route
 * is what makes it tenant-scoped. So the fan-out lives here, in the BFF, rather
 * than in the browser: a My Apps grid otherwise costs one round-trip per card on
 * every poll, and the launch route would have no way to check readiness at all.
 */

/** Subscription statuses that can launch an app: Trial (1) and Active (4). */
const LIVE_STATUSES = new Set<number | string>([1, 4, "Trial", "Active"])

export type ProvisioningRow = Record<string, unknown>

/**
 * Provisioning rows for every live subscription an organization holds.
 *
 * Subscriptions with no provisioning row are simply absent: that means either
 * "predates provisioning" or "the outbox row hasn't committed yet", neither of
 * which is an error, and both of which the caller interprets for itself.
 */
export async function fetchOrgProvisioningRows(
  accessToken: string,
  organizationId: string,
): Promise<ProvisioningRow[]> {
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` }

  let subscriptions: Record<string, unknown>[]
  try {
    const res = await fetch(
      `${SUBSCRIPTION_SERVICE_URL}api/organization/subscriptions/by/organization/${organizationId}`,
      { headers, cache: "no-store" },
    )
    const json = await res.json().catch(() => null)
    subscriptions = json?.state && Array.isArray(json.data) ? (json.data as Record<string, unknown>[]) : []
  } catch {
    return []
  }

  const live = subscriptions.filter((s) => LIVE_STATUSES.has(s.status as number | string))

  const rows = await Promise.all(
    live.map(async (s) => {
      const id = String(s.id ?? "")
      if (!id) return null
      try {
        const res = await fetch(`${SUBSCRIPTION_SERVICE_URL}api/provisioning/subscription/${id}`, {
          headers,
          cache: "no-store",
        })
        const json = await res.json().catch(() => null)
        return json?.state && json.data ? (json.data as ProvisioningRow) : null
      } catch {
        return null
      }
    }),
  )

  return rows.filter((r): r is ProvisioningRow => r !== null)
}

export type LaunchReadiness =
  | { ready: true }
  | { ready: false; reason: "provisioning" | "failed"; provisioningId: string | null }

/**
 * Whether an organization may actually be sent into an application.
 *
 * Gates on `isReady` rather than on the subscription being Active — those are two
 * different facts, and this is the last check before a browser navigates away. An
 * application with no provisioning row is treated as launchable: organizations
 * that subscribed before provisioning existed have working applications and no
 * row, and walling them would break every pre-existing customer.
 */
export async function checkLaunchReadiness(
  accessToken: string,
  organizationId: string,
  applicationId: string,
): Promise<LaunchReadiness> {
  const rows = await fetchOrgProvisioningRows(accessToken, organizationId)
  const row = rows.find((r) => String(r.applicationId ?? "").toLowerCase() === applicationId.toLowerCase())

  if (!row) return { ready: true }
  if (row.isReady === true) return { ready: true }

  const provisioningId = row.id ? String(row.id) : null
  // ProvisioningStatus.Failed === 4
  return Number(row.status) === 4
    ? { ready: false, reason: "failed", provisioningId }
    : { ready: false, reason: "provisioning", provisioningId }
}
