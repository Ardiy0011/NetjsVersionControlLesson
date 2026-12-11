import { NextResponse } from "next/server"
import { ACCESS_COOKIE, AUTH_SERVICE_URL, REFRESH_COOKIE } from "@/lib/bff/config"
import { cookies } from "next/headers"

/**
 * Logout — best-effort tell the auth service, then clear the cookies regardless.
 * Clearing locally must never depend on the upstream call succeeding.
 */
export async function POST() {
  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value

  if (access) {
    try {
      await fetch(`${AUTH_SERVICE_URL}account/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${access}` },
        cache: "no-store",
      })
    } catch {
      /* best-effort — we still clear the session below */
    }
  }

  const res = NextResponse.json({ state: true, message: "Signed out." })
  res.cookies.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 })
  res.cookies.set(REFRESH_COOKIE, "", { path: "/", maxAge: 0 })
  return res
}
