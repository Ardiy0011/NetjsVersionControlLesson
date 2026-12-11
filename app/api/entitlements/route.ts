import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { ACCESS_COOKIE, SAAS_APP_ORIGINS, SUBSCRIPTION_SERVICE_URL } from "@/lib/bff/config"
import { isExpired, sessionFromToken } from "@/lib/bff/session"
import {
  decryptEntitlements,
  entitlementKeysConfigured,
  EntitlementDecryptError,
} from "@/lib/bff/entitlements"

/**
 * The current organization's ENTITLEMENTS, decrypted.
 *
 * Fetches the signed bundle from the subscription service
 * (`GET api/entitlements/{organizationId}?applicationFilter=`), verifies its
 * HMAC, decrypts it, and returns the plain payload: the boolean code list plus
 * the v2 typed collections (limits, limitPolicies, credits, config).
 *
 * ── Why the portal does this ─────────────────────────────────────────────────
 * The bundle can only be opened with the subscription service's two keys, and a
 * key stops being a secret the moment it reaches a browser. The apps that need
 * entitlements — Siba HR and every app after it — are browser bundles. So the
 * portal, which is a server, opens the box for them. The keys live in this
 * app's server environment and never travel further.
 *
 * Unlike the plaintext `codes/{organizationId}` endpoint, this path actually
 * VERIFIES the bundle's signature and honours its expiry, so a stale or
 * tampered payload is refused rather than acted on.
 *
 * ── Who may call it ──────────────────────────────────────────────────────────
 * Same trust boundary as /api/auth/handoff: first-party Siba apps on an
 * allowlisted origin, authenticated by the portal's own session cookie (which
 * the browser only sends because they are same-site). A same-origin call from
 * the portal itself sends no Origin header and is allowed.
 *
 * Query: ?app={slug} to limit the bundle to one application's codes.
 */

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin || !SAAS_APP_ORIGINS.includes(origin)) return {}
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  }
}

/** Preflight — only for allowlisted origins. */
export async function OPTIONS(req: Request) {
  const headers = corsHeaders(req.headers.get("origin"))
  return new NextResponse(null, { status: Object.keys(headers).length ? 204 : 403, headers })
}

export async function GET(req: Request) {
  const origin = req.headers.get("origin")
  const cors = corsHeaders(origin)

  // An origin we don't recognise learns nothing about this organization.
  if (origin && Object.keys(cors).length === 0) {
    return NextResponse.json(
      { state: false, message: "This origin is not permitted to read entitlements.", data: null },
      { status: 403 },
    )
  }

  const headers = { ...cors, "Cache-Control": "no-store" }

  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value
  if (!access || isExpired(access)) {
    return NextResponse.json({ state: false, message: "Not signed in.", data: null }, { status: 401, headers })
  }

  const session = sessionFromToken(access)
  if (!session?.organizationId) {
    return NextResponse.json(
      { state: false, message: "No organization in session.", data: null },
      { status: 400, headers },
    )
  }

  // Answer honestly rather than as an auth failure: a missing key is a
  // deployment mistake on this app, not a problem with the caller's session.
  if (!entitlementKeysConfigured()) {
    return NextResponse.json(
      {
        state: false,
        message:
          "Entitlements are unavailable: this portal is missing ENTITLEMENTS_ENCRYPTION_KEY / ENTITLEMENTS_SIGNING_KEY.",
        data: null,
      },
      { status: 503, headers },
    )
  }

  const applicationFilter = new URL(req.url).searchParams.get("app")
  const query = applicationFilter ? `?applicationFilter=${encodeURIComponent(applicationFilter)}` : ""

  let upstream: Response
  try {
    upstream = await fetch(
      `${SUBSCRIPTION_SERVICE_URL}api/entitlements/${session.organizationId}${query}`,
      {
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${access}` },
        cache: "no-store",
      },
    )
  } catch {
    return NextResponse.json(
      { state: false, message: "We couldn't reach the subscription service.", data: null },
      { status: 502, headers },
    )
  }

  const json = await upstream.json().catch(() => null)

  // The service answers 400 through this path when the organization has no
  // active subscription ([ValidSubscription]). That is a definitive "entitled to
  // nothing", not a failure — pass it through so callers can wall confidently.
  if (!upstream.ok || !json?.state || !json?.data) {
    return NextResponse.json(
      {
        state: false,
        message: json?.message ?? "Entitlements could not be retrieved.",
        data: null,
      },
      { status: upstream.status, headers },
    )
  }

  let payload
  try {
    payload = decryptEntitlements(json.data.encryptedData, json.data.hash)
  } catch (e) {
    const message =
      e instanceof EntitlementDecryptError ? e.message : "The entitlement bundle could not be read."
    // 502: the upstream answered, but with something we cannot trust.
    return NextResponse.json({ state: false, message, data: null }, { status: 502, headers })
  }

  return NextResponse.json(
    {
      state: true,
      message: "Success",
      data: {
        // Contract version of the bundle we opened, passed through so a reader can
        // tell "this plan grants no limits" (v2, empty map) from "this bundle predates
        // typed entitlements" (v1, no map at all). Those must not be treated alike:
        // the first means zero, the second means unknown.
        version: payload.version ?? 1,
        // Boolean grants — what the gating engines consume. Matched hierarchically.
        codes: payload.entitlements ?? [],
        // ── Typed collections (payload v2) ────────────────────────────────────────
        // Forwarded verbatim, INCLUDING the "unlimited" string literal and the exact
        // key spellings. Do not normalise them here: "unlimited" is deliberately a
        // string rather than null because null and absent are the same thing to too
        // many JSON libraries, and conflating "no cap" with "no grant" fails open on
        // precisely the field that gates revenue. An absent key means NOT GRANTED —
        // effective value zero — never unlimited.
        limits: payload.limits ?? {},
        limitPolicies: payload.limitPolicies ?? {},
        credits: payload.credits ?? {},
        config: payload.config ?? {},
        applications: payload.applications ?? json.data.applications ?? [],
        organizationId: payload.organizationId ?? session.organizationId,
        expiresAt: payload.expiresAt ?? json.data.expiresAt ?? null,
        // Seat cap. Enforced by the auth service at member-add time; exposed
        // here so a UI can show "9 of 10 seats used" without a second call.
        // Also mirrored into `limits` as "{slug}.core.users".
        maxUsers: payload.maxUsers ?? null,
      },
    },
    { headers },
  )
}
