import { NextResponse } from "next/server"
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  AUTH_SERVICE_URL,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  cookieOptions,
} from "@/lib/bff/config"
import { sessionFromToken } from "@/lib/bff/session"

/**
 * Login — the BFF owns the credential exchange.
 *
 * The tokens are written to httpOnly cookies and NEVER returned to the browser,
 * so an XSS can't read them. The client only gets the render-only session.
 *
 * MFA: the auth service issues tokens on password success regardless of the
 * user's two-factor setting, so enforcement lives HERE — when the account has
 * MFA enabled, no cookies are set until a valid authenticator code accompanies
 * the credentials. The first call (no code) answers `mfaRequired: true`; the
 * client re-submits with `code`.
 */
export async function POST(req: Request) {
  let body: { username?: string; password?: string; code?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ state: false, message: "Invalid request." }, { status: 400 })
  }

  if (!body.username || !body.password) {
    return NextResponse.json(
      { state: false, message: "Enter your username and password." },
      { status: 400 },
    )
  }

  let upstream: Response
  try {
    upstream = await fetch(`${AUTH_SERVICE_URL}account/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: body.username, password: body.password }),
      cache: "no-store",
    })
  } catch {
    return NextResponse.json(
      { state: false, message: "We couldn't reach the authentication service. Is it running?" },
      { status: 502 },
    )
  }

  const json = await upstream.json().catch(() => null)

  // The service reports business failures via `state`, sometimes on a 200.
  if (!json?.state || !json?.data?.accessToken) {
    return NextResponse.json(
      { state: false, message: json?.message },
      { status: upstream.ok ? 401 : upstream.status },
    )
  }

  const { accessToken, refreshToken, user } = json.data

  // ── MFA gate ─────────────────────────────────────────────────────────────
  if (user?.twoFactorEnabled === true) {
    if (!body.code) {
      // Password is right, but the session is NOT established yet.
      return NextResponse.json({
        state: true,
        message: "Enter the code from your authenticator app.",
        data: { mfaRequired: true },
      })
    }

    let verify: Response
    try {
      verify = await fetch(
        `${AUTH_SERVICE_URL}account/authorize/${encodeURIComponent(body.code)}/${encodeURIComponent(body.username)}`,
        { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store" },
      )
    } catch {
      return NextResponse.json(
        { state: false, message: "We couldn't verify the code. Please try again." },
        { status: 502 },
      )
    }
    const verifyJson = await verify.json().catch(() => null)
    if (!verifyJson?.state) {
      return NextResponse.json(
        { state: false, message: "That code isn't valid — check your authenticator app.", data: { mfaRequired: true } },
        { status: 401 },
      )
    }
  }

  const session = sessionFromToken(accessToken)

  const res = NextResponse.json({
    state: true,
    message: json.message ?? "Signed in.",
    data: { session, user },
  })
  res.cookies.set(ACCESS_COOKIE, accessToken, cookieOptions(ACCESS_MAX_AGE))
  if (refreshToken) res.cookies.set(REFRESH_COOKIE, refreshToken, cookieOptions(REFRESH_MAX_AGE))
  return res
}
