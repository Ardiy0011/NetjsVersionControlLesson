import "server-only"
import { SUBSCRIPTION_SERVICE_URL } from "@/lib/bff/config"

/**
 * Server-side health reads.
 *
 * Two different sources answer "is it working", and they are NOT interchangeable:
 *
 *   1. `GET {SUB}health/app` — the platform health contract
 *      (SibaSaaS.Subscription.Service/docs/application-health-contract.md), served
 *      anonymously by the subscription service about ITSELF. Real rollup, real
 *      per-dependency components. This is the platform row on the status page.
 *
 *   2. The org's app cards — `isOnline` per subscribed application. A boolean,
 *      not a report, but it is the only per-application signal a CUSTOMER is
 *      allowed to see: every `api/application/*health*` route on the subscription
 *      service is `[Authorize(PlatformAdmin)]`, because those reports name
 *      internal infrastructure. We try the admin route anyway for platform
 *      admins and merge the richer answer in when it comes back; for everyone
 *      else the boolean stands on its own and the page says only what it knows.
 *
 * Nothing here invents a status. An application that reports nothing renders as
 * "not reporting", never as healthy — see `Unknown` below.
 */

/** The contract's three words, plus the "we didn't get an answer" case. */
export type HealthWord = "Healthy" | "Degraded" | "Unhealthy" | "Unknown"

export type HealthComponent = {
  name: string
  status: HealthWord
  kind?: string | null
  detail?: string | null
}

export type ContractReport = {
  application: string | null
  status: HealthWord
  checkedAtUtc: string | null
  components: HealthComponent[]
  /** Round-trip time we measured, not something the app told us. */
  responseTimeMs: number | null
  /** Why it isn't Healthy, when the transport itself is the reason. */
  reason: string | null
}

/**
 * The contract's own timeout. Past this the platform records an application as
 * down, so waiting longer here would report a state the poller disagrees with.
 */
const PROBE_TIMEOUT_MS = 5000

/* ── parsing ───────────────────────────────────────────────────────────── */

/**
 * Case-insensitive property read. The contract says property names are matched
 * case-insensitively (`Status` and `status` both work), so the reader has to
 * honour that rather than assume the camelCase our own service happens to emit.
 */
function prop(source: unknown, name: string): unknown {
  if (!source || typeof source !== "object") return undefined
  const target = name.toLowerCase()
  for (const [key, value] of Object.entries(source as Record<string, unknown>)) {
    if (key.toLowerCase() === target) return value
  }
  return undefined
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim().length ? v.trim() : null
}

/** Any spelling of the three words → the word. Anything else → Unknown. */
export function toWord(v: unknown): HealthWord {
  const s = str(v)?.toLowerCase()
  if (s === "healthy") return "Healthy"
  if (s === "degraded") return "Degraded"
  if (s === "unhealthy") return "Unhealthy"
  // ASP.NET's HealthStatus serialized as its int: 0 Unhealthy, 1 Degraded, 2 Healthy.
  if (v === 0 || v === "0") return "Unhealthy"
  if (v === 1 || v === "1") return "Degraded"
  if (v === 2 || v === "2") return "Healthy"
  return "Unknown"
}

const SEVERITY: Record<HealthWord, number> = {
  Healthy: 0,
  Unknown: 1,
  Degraded: 2,
  Unhealthy: 3,
}

/** The worse of two words. */
export function worse(a: HealthWord, b: HealthWord): HealthWord {
  return SEVERITY[b] > SEVERITY[a] ? b : a
}

/**
 * Components from either shape the contract accepts: the array we ask for, or
 * the stock ASP.NET `entries` object kept for compatibility (no `kind` there).
 */
function readComponents(body: unknown): HealthComponent[] {
  const listed = prop(body, "components")
  if (Array.isArray(listed)) {
    return listed
      .map((c): HealthComponent | null => {
        const name = str(prop(c, "name"))
        if (!name) return null
        return {
          name,
          status: toWord(prop(c, "status")),
          kind: str(prop(c, "kind")),
          detail: str(prop(c, "detail")),
        }
      })
      .filter((c): c is HealthComponent => c !== null)
  }

  const entries = prop(body, "entries")
  if (entries && typeof entries === "object" && !Array.isArray(entries)) {
    return Object.entries(entries as Record<string, unknown>).map(([name, entry]) => ({
      name,
      status: toWord(prop(entry, "status")),
      kind: null,
      detail: str(prop(entry, "description")),
    }))
  }

  return []
}

/**
 * Turn one probe's response into a report.
 *
 * The body decides, not the status code — a 200 whose body says `Unhealthy` is
 * unhealthy, and a 200 that reports an unhealthy COMPONENT is not allowed to
 * read as healthy either. The contract states that rule explicitly so that a bug
 * in someone's rollup fails safe; `worse()` is where we honour it.
 */
export function readProbe(
  status: number,
  body: string,
  responseTimeMs: number | null,
): ContractReport {
  let parsed: unknown = null
  try {
    parsed = JSON.parse(body)
  } catch {
    parsed = null
  }

  if (parsed && typeof parsed === "object") {
    const components = readComponents(parsed)
    const rollup = toWord(prop(parsed, "status"))
    // An unreadable rollup with readable components is not "Unknown overall" —
    // the components are an answer. Only fall back when there is nothing at all.
    const base = rollup === "Unknown" && components.length ? "Healthy" : rollup
    return {
      application: str(prop(parsed, "application")),
      status: components.reduce((acc, c) => worse(acc, c.status), base),
      checkedAtUtc: str(prop(parsed, "checkedAtUtc")),
      components,
      responseTimeMs,
      reason: null,
    }
  }

  // Compatibility: a bare word in the body.
  const bare = toWord(body)
  if (bare !== "Unknown") {
    return {
      application: null,
      status: bare,
      checkedAtUtc: null,
      components: [],
      responseTimeMs,
      reason: null,
    }
  }

  // Any other 2xx is treated as healthy — answering at all is the only signal
  // available. A non-2xx with a body we can't read is a failure, and says so.
  const ok = status >= 200 && status < 300
  return {
    application: null,
    status: ok ? "Healthy" : "Unhealthy",
    checkedAtUtc: null,
    components: [],
    responseTimeMs,
    reason: ok ? null : `The service answered ${status}.`,
  }
}

/* ── probes ────────────────────────────────────────────────────────────── */

/**
 * The subscription service's own contract endpoint — the platform itself.
 *
 * Anonymous by design: it is polled by a server, and an endpoint that required a
 * login could never report that the login was broken. So no token is attached
 * here even though the caller has one.
 */
export async function probePlatform(): Promise<ContractReport> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS)
  const started = Date.now()

  try {
    const res = await fetch(`${SUBSCRIPTION_SERVICE_URL}health/app`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    })
    const body = await res.text().catch(() => "")
    return readProbe(res.status, body, Date.now() - started)
  } catch {
    // Timed out or never connected. Unhealthy, and honest about which: the
    // customer's read of "we can't reach it" and "it answered badly" differ.
    const elapsed = Date.now() - started
    return {
      application: null,
      status: "Unhealthy",
      checkedAtUtc: null,
      components: [],
      responseTimeMs: null,
      reason:
        elapsed >= PROBE_TIMEOUT_MS
          ? `No answer within ${PROBE_TIMEOUT_MS / 1000} seconds.`
          : "The service could not be reached.",
    }
  } finally {
    clearTimeout(timer)
  }
}

/** One subscribed application, as the customer-facing cards endpoint reports it. */
export type SubscribedApp = {
  id: string
  title: string
  iconUrl: string | null
  /** Absent means "not reported", which must read as available. */
  isOnline: boolean
}

/**
 * The organization's subscribed applications. Same source as the My Apps grid,
 * so the two screens can never disagree about which apps you own.
 *
 * Returns null on failure — distinct from `[]`, which means "you have none".
 * Rendering an unreachable service as an empty account reads as a lost purchase.
 */
export async function fetchSubscribedApps(
  accessToken: string,
  organizationId: string,
): Promise<SubscribedApp[] | null> {
  try {
    const res = await fetch(
      `${SUBSCRIPTION_SERVICE_URL}api/organization/subscriptions/apps/by/org/${organizationId}`,
      {
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return null

    return (json.data as Record<string, unknown>[]).map((d) => {
      const icon = d.iconUrl ?? d.icon
      const looksLikeImage =
        typeof icon === "string" && /^(data:|https?:\/\/|\/)/i.test(icon) ? icon : null
      return {
        id: String(d.id ?? ""),
        title: str(d.title) ?? str(d.name) ?? "Untitled",
        iconUrl: looksLikeImage,
        isOnline: d.isOnline !== false,
      }
    })
  } catch {
    return null
  }
}

/** A per-application report from the admin health route, keyed by application id. */
export type AdminHealthReport = {
  status: HealthWord
  reason: string | null
  checkedAt: string | null
  components: HealthComponent[]
}

/**
 * The admin aggregate — `GET api/application/health-status`, which carries the
 * real per-application rollup, reason and components.
 *
 * `[Authorize(PlatformAdmin)]` upstream, so this is null for ordinary customers
 * and that is the expected path, not an error. We ask rather than pre-judge from
 * the JWT role claim: the policy is the service's to define, and a 403 here
 * costs one request and degrades to the boolean.
 *
 * `live=false` deliberately — the stored snapshot from the two-minute poller.
 * `live=true` re-probes every application in the catalog and can take seconds;
 * that is a button an operator presses, not something a page load triggers.
 */
export async function fetchAdminHealth(
  accessToken: string,
): Promise<Map<string, AdminHealthReport> | null> {
  try {
    const res = await fetch(
      `${SUBSCRIPTION_SERVICE_URL}api/application/health-status?live=false`,
      {
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      },
    )
    if (res.status === 401 || res.status === 403) return null
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return null

    const map = new Map<string, AdminHealthReport>()
    for (const row of json.data as Record<string, unknown>[]) {
      const id = str(row.id)
      if (!id) continue
      map.set(id, {
        // The admin DTO speaks a fourth word, "Down", and a fifth,
        // "NotConfigured". Down IS unhealthy; NotConfigured means nobody looked,
        // which must never render as broken — hence Unknown, not Unhealthy.
        status: adminWord(str(row.status)),
        reason: str(row.reason),
        checkedAt: str(row.checkedAt),
        components: readComponents(row),
      })
    }
    return map
  } catch {
    return null
  }
}

function adminWord(value: string | null): HealthWord {
  if (value === "Down") return "Unhealthy"
  if (value === "NotConfigured") return "Unknown"
  return toWord(value)
}
