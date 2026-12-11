import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  ACCESS_COOKIE,
  AUTH_SERVICE_URL,
  REFRESH_COOKIE,
  SAAS_APP_ORIGINS,
} from "@/lib/bff/config"
import { isExpired, sessionFromToken } from "@/lib/bff/session"

/**
 * Single sign-on handoff for the Siba applications.
 *
 * A launched app (e.g. Siba HR at /sass/hr) arrives with the `siba_ctx` context
 * cookie but no credentials, so it would otherwise show its own login form —
 * defeating the point of launching from the portal. This endpoint lets a
 * FIRST-PARTY sibling app exchange the user's existing portal session for the
 * access token it needs, so the launch lands signed in.
 *
 * Why this is safe:
 *  · The caller must be on an ALLOWLISTED origin (SAAS_APP_ORIGINS). The token
 *    is echoed only to that origin, never `*`.
 *  · It works on the strength of the portal's own httpOnly session cookie —
 *    the browser only sends it because portal and app are the same site
 *    (same registrable domain; the port is irrelevant to same-site), so a
 *    third-party site cannot trigger it.
 *  · Nothing new is minted: it hands over the session the user already has,
 *    and an expired session is refused.
 *
 * The response is shaped like the auth service's LoginResult so the receiving
 * app can feed it straight into its own session store.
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
  const origin = req.headers.get("origin")
  const headers = corsHeaders(origin)
  return new NextResponse(null, {
    status: Object.keys(headers).length ? 204 : 403,
    headers,
  })
}

export async function GET(req: Request) {
  const origin = req.headers.get("origin")
  const cors = corsHeaders(origin)

  // An origin we don't recognise never learns anything about the session.
  if (origin && Object.keys(cors).length === 0) {
    return NextResponse.json(
      { state: false, message: "This origin is not permitted to exchange a session." },
      { status: 403 },
    )
  }

  const headers = { ...cors, "Cache-Control": "no-store" }

  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value
  const refresh = jar.get(REFRESH_COOKIE)?.value

  if (!access || isExpired(access)) {
    return NextResponse.json(
      { state: false, message: "No active portal session." },
      { status: 401, headers },
    )
  }

  const session = sessionFromToken(access)
  if (!session) {
    return NextResponse.json(
      { state: false, message: "The portal session could not be read." },
      { status: 401, headers },
    )
  }

  // The receiving app wants a real user record (it drives its profile/menus).
  // Use the SELF-scoped endpoint: GET api/User/{id} sits behind the
  // user-management policies and would refuse an ordinary account.
  let user: unknown = null
  try {
    const res = await fetch(`${AUTH_SERVICE_URL}Account/profile`, {
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${access}` },
      cache: "no-store",
    })
    const json = await res.json().catch(() => null)
    if (json?.state) user = json.data
  } catch {
    /* non-fatal — the app can still run off the token + claims below */
  }

  return NextResponse.json(
    {
      state: true,
      message: "Success",
      // LoginResult-shaped: drop-in for the receiving app's session store.
      data: {
        accessToken: access,
        refreshToken: refresh ?? null,
        username: session.userName,
        organisationId: session.organizationId,
        user,
      },
    },
    { headers },
  )
}
