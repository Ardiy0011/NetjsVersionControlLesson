import { NextResponse } from "next/server"
import { AUTH_SERVICE_URL } from "@/lib/bff/config"

/**
 * Invitation acceptance — the BFF face of the auth service's
 * `POST api/v1/organization-invitations/accept`.
 *
 * Two modes (from the emailed link's fragment):
 *   · "new"      — the invitee has no account yet: anonymous accept with the
 *                  password they chose.
 *   · "existing" — the invitee already has an account: the backend demands a
 *                  FRESHLY issued bearer (auth_time within minutes). The BFF
 *                  performs that sign-in upstream and uses the token for the
 *                  accept call only — no cookies are set, nothing persists;
 *                  acceptance rotates the security stamp and revokes refresh
 *                  tokens anyway, and the user signs in normally afterwards.
 *
 * The invitation token and passwords are never logged, and responses are
 * marked no-store.
 */

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, max-age=0",
  "Referrer-Policy": "no-referrer",
} as const

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE })
}

export async function POST(req: Request) {
  let body: {
    mode?: "new" | "existing"
    token?: string
    newPassword?: string
    username?: string
    password?: string
  }
  try {
    body = await req.json()
  } catch {
    return json({ state: false, message: "Invalid request." }, 400)
  }

  if (!body.token || (body.mode !== "new" && body.mode !== "existing")) {
    return json({ state: false, message: "This invitation is invalid, expired, revoked, or has already been used." }, 400)
  }

  let bearer: string | null = null

  if (body.mode === "existing") {
    if (!body.username || !body.password) {
      return json(
        { state: false, message: "Sign in with your existing account to accept this invitation.", data: { reauthenticationRequired: true } },
        401,
      )
    }
    let loginRes: Response
    try {
      loginRes = await fetch(`${AUTH_SERVICE_URL}account/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: body.username, password: body.password }),
        cache: "no-store",
      })
    } catch {
      return json({ state: false, message: "We couldn't reach the authentication service." }, 502)
    }
    const loginJson = await loginRes.json().catch(() => null)
    if (!loginJson?.state || !loginJson?.data?.accessToken) {
      return json(
        { state: false, message: loginJson?.message ?? "Invalid username or password.", data: { reauthenticationRequired: true } },
        401,
      )
    }
    bearer = loginJson.data.accessToken as string
  } else if (!body.newPassword) {
    return json({ state: false, message: "Choose a password to finish setting up your account." }, 400)
  }

  let upstream: Response
  try {
    upstream = await fetch(`${AUTH_SERVICE_URL}v1/organization-invitations/accept`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      },
      body: JSON.stringify(
        body.mode === "new" ? { token: body.token, newPassword: body.newPassword } : { token: body.token },
      ),
      cache: "no-store",
    })
  } catch {
    return json({ state: false, message: "We couldn't reach the authentication service." }, 502)
  }

  const upstreamJson = await upstream.json().catch(() => null)

  // Existing-user staleness → surface as a reauthentication signal.
  if (upstream.status === 401) {
    return json(
      {
        state: false,
        message: upstreamJson?.message ?? "Please sign in again to accept this invitation.",
        data: { reauthenticationRequired: true },
      },
      401,
    )
  }

  return json(
    upstreamJson ?? { state: false, message: "Unexpected response from the authentication service." },
    upstream.ok ? 200 : upstream.status,
  )
}
