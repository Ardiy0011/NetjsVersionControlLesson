import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { ACCESS_COOKIE } from "@/lib/bff/config"
import { isExpired, sessionFromToken } from "@/lib/bff/session"
import {
  fetchAdminHealth,
  fetchSubscribedApps,
  probePlatform,
  type HealthComponent,
  type HealthWord,
} from "@/lib/bff/health"

/**
 * Service health for the signed-in customer — one request, everything the
 * status page shows.
 *
 * Composed here rather than in the browser for three reasons: the platform
 * contract endpoint (`{SUB}health/app`) is on the service's root and not behind
 * the authenticated proxy; the admin aggregate needs a token the browser must
 * never hold a decision about; and the page would otherwise make three calls to
 * render one sentence.
 *
 * NOT this app's own liveness probe. That is deliberately not what lives at
 * `/api/health` — this route is authenticated, tenant-scoped, and answers a
 * customer question ("are the apps I pay for working?"), which is a different
 * question from "is this Next.js process up".
 */

/** The words the CUSTOMER reads. Deliberately not the contract's vocabulary. */
export type CustomerStatus = "operational" | "degraded" | "unavailable" | "unknown"

const CUSTOMER_WORD: Record<HealthWord, CustomerStatus> = {
  Healthy: "operational",
  Degraded: "degraded",
  Unhealthy: "unavailable",
  Unknown: "unknown",
}

const RANK: Record<CustomerStatus, number> = {
  operational: 0,
  unknown: 1,
  degraded: 2,
  unavailable: 3,
}

export async function GET(req: Request) {
  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value

  if (!access || isExpired(access)) {
    return NextResponse.json({ state: false, message: "Not signed in." }, { status: 401 })
  }

  const session = sessionFromToken(access)
  const requested = new URL(req.url).searchParams.get("organizationId")

  // Render-only check that stops an obvious cross-tenant read early. The
  // subscription service scopes every call behind this itself — this is not the
  // boundary, it just avoids a pointless round-trip.
  if (
    requested &&
    !session?.isAdmin &&
    session?.organizationId &&
    session.organizationId !== requested
  ) {
    return NextResponse.json(
      { state: false, message: "You are not authorized to read this organization." },
      { status: 403 },
    )
  }

  const organizationId = requested ?? session?.organizationId ?? null

  // The platform probe does not depend on the org lookups, so it runs alongside
  // them — the page's slowest path is one probe, not three chained requests.
  const [platform, apps, adminHealth] = await Promise.all([
    probePlatform(),
    organizationId ? fetchSubscribedApps(access, organizationId) : Promise.resolve([]),
    fetchAdminHealth(access),
  ])

  /**
   * Per-application status.
   *
   * `detailed` records WHICH source answered, so the page can say "checked 2
   * minutes ago" when it genuinely knows that and stay quiet when all it has is
   * a boolean. A status page that implies a precision it doesn't have is worse
   * than one that admits the limit.
   */
  const applications = (apps ?? []).map((app) => {
    const report = adminHealth?.get(app.id)
    if (report) {
      return {
        id: app.id,
        title: app.title,
        iconUrl: app.iconUrl,
        status: CUSTOMER_WORD[report.status],
        detail: report.reason,
        checkedAt: report.checkedAt,
        components: publicComponents(report.components),
        detailed: true,
      }
    }
    return {
      id: app.id,
      title: app.title,
      iconUrl: app.iconUrl,
      status: (app.isOnline ? "operational" : "unavailable") as CustomerStatus,
      detail: null,
      checkedAt: null,
      components: [],
      detailed: false,
    }
  })

  const platformStatus = CUSTOMER_WORD[platform.status]

  // The rollup the banner reads. The platform counts: an application can be
  // answering perfectly while sign-in and subscriptions are down, and a customer
  // who cannot sign in is not "all systems operational".
  const overall = [platformStatus, ...applications.map((a) => a.status)].reduce(
    (acc, s) => (RANK[s] > RANK[acc] ? s : acc),
    "operational" as CustomerStatus,
  )

  return NextResponse.json({
    state: true,
    message: "Success",
    data: {
      overall,
      // When the org lookup FAILED (null) rather than answering "none", say so
      // — an unreachable service must not render as an empty account.
      applicationsUnavailable: apps === null,
      applications,
      platform: {
        name: "Accounts, billing & subscriptions",
        status: platformStatus,
        detail: platform.reason,
        // The service's own `checkedAtUtc` when it sent one — it knows better
        // than we do when its checks actually ran.
        checkedAt: platform.checkedAtUtc,
        responseTimeMs: platform.responseTimeMs,
        components: publicComponents(platform.components),
      },
      /** When we asked. Distinct from when the checks ran. */
      asOf: new Date().toISOString(),
    },
  })
}

/**
 * Component list as a CUSTOMER may read it.
 *
 * Names are rewritten to what the dependency does, not what it is: "postgres"
 * is an implementation detail a customer has no use for and no context to judge,
 * and the internal names are also what an attacker would like to learn. `detail`
 * survives only on a component that is actually failing, where it is the whole
 * point of the row — and the contract already forbids anything sensitive in it.
 */
function publicComponents(components: HealthComponent[]) {
  return components.map((c) => ({
    name: friendlyName(c.name, c.kind),
    status: CUSTOMER_WORD[c.status],
    detail: c.status === "Healthy" ? null : c.detail,
  }))
}

const KIND_LABEL: Record<string, string> = {
  database: "Database",
  cache: "Cache",
  broker: "Background jobs",
  service: "Service",
}

function friendlyName(name: string, kind?: string | null): string {
  const byKind = kind ? KIND_LABEL[kind.toLowerCase()] : undefined
  if (byKind && byKind !== "Service") return byKind

  // No kind to go on — infer from the name the same way the service's own
  // response writer does, so both ends classify "postgres" identically.
  const n = name.toLowerCase()
  if (n.includes("postgres") || n.includes("sql") || n.includes("db")) return "Database"
  if (n.includes("redis") || n.includes("cache")) return "Cache"
  if (n.includes("rabbit") || n.includes("bus") || n.includes("queue")) return "Background jobs"
  return name
}
