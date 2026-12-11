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
 * Passkey (WebAuthn) sign-in completion.
 *
 * The browser does the assertion ceremony against options fetched from the auth
 * service (api/AuthN/authenticate/options, anonymous, via the proxy); the
 * signed assertion lands here, the BFF forwards it to
 * api/AuthN/authenticate/complete, and — like password login — the resulting
 * token pair goes into httpOnly cookies, never to the browser.
 */
export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ state: false, message: "Invalid request." }, { status: 400 })
  }

  let upstream: Response
  try {
    upstream = await fetch(`${AUTH_SERVICE_URL}AuthN/authenticate/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    })
  } catch {
    return NextResponse.json(
      { state: false, message: "We couldn't reach the authentication service." },
      { status: 502 },
    )
  }

  const json = await upstream.json().catch(() => null)
  if (!json?.state || !json?.data?.accessToken) {
    return NextResponse.json(
      { state: false, message: json?.message ?? "Passkey sign-in failed." },
      { status: upstream.ok ? 401 : upstream.status },
    )
  }

  const { accessToken, refreshToken, user } = json.data
  const res = NextResponse.json({
    state: true,
    message: json.message ?? "Signed in.",
    data: { session: sessionFromToken(accessToken), user },
  })
  res.cookies.set(ACCESS_COOKIE, accessToken, cookieOptions(ACCESS_MAX_AGE))
  if (refreshToken) res.cookies.set(REFRESH_COOKIE, refreshToken, cookieOptions(REFRESH_MAX_AGE))
  return res
}
