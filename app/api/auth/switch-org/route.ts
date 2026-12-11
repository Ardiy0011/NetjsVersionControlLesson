import { NextResponse } from "next/server"
import { cookies } from "next/headers"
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
 * Switch the active organization.
 *
 * The auth service re-mints the token pair with the new `Organization` /
 * `org_type` claims — so this MUST swap the cookies, otherwise the session keeps
 * the stale org and company features never unlock after onboarding.
 */
export async function POST(req: Request) {
  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value
  if (!access) {
    return NextResponse.json({ state: false, message: "Not signed in." }, { status: 401 })
  }

  let body: { organizationId?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ state: false, message: "Invalid request." }, { status: 400 })
  }
  if (!body.organizationId) {
    return NextResponse.json({ state: false, message: "Choose an organization." }, { status: 400 })
  }

  let upstream: Response
  try {
    upstream = await fetch(`${AUTH_SERVICE_URL}account/switch/organization`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${access}` },
      body: JSON.stringify({ organizationId: body.organizationId }),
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
      { state: false, message: json?.message ?? "We couldn't switch organization." },
      { status: upstream.ok ? 400 : upstream.status },
    )
  }

  const { accessToken, refreshToken } = json.data
  const res = NextResponse.json({
    state: true,
    message: json.message ?? "Switched organization.",
    data: { session: sessionFromToken(accessToken) },
  })
  res.cookies.set(ACCESS_COOKIE, accessToken, cookieOptions(ACCESS_MAX_AGE))
  if (refreshToken) res.cookies.set(REFRESH_COOKIE, refreshToken, cookieOptions(REFRESH_MAX_AGE))
  return res
}
