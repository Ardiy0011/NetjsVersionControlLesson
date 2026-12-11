import { NextResponse, type NextRequest } from "next/server"

/**
 * Route protection — UX only.
 *
 * This just spares a signed-out user a flash of an empty app shell. It is NOT a
 * security boundary: the services enforce authorization themselves, and pages
 * still have to handle a 401/403 mid-session (tokens expire). Never move an
 * access decision here.
 */
const ACCESS_COOKIE = "siba_at"

/** Everything under these needs a session. */
const PROTECTED = ["/apps", "/org-select", "/admin", "/reports", "/system-admin", "/dashboard", "/launch"]

/**
 * Presence of the cookie is not enough — after time away the browser still
 * holds an EXPIRED token, and treating that as "signed in" bounced /login to
 * /org-select where every call then 401s. Decode the JWT payload (edge-safe,
 * no verification — this is UX routing, not authorization) and require a
 * future `exp`.
 */
function hasLiveSession(token: string | undefined): boolean {
  if (!token) return false
  try {
    const payload = token.split(".")[1]
    if (!payload) return false
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/")
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=")
    const claims = JSON.parse(atob(padded)) as { exp?: number }
    return typeof claims.exp === "number" && Date.now() < claims.exp * 1000
  } catch {
    return false
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const hasSession = hasLiveSession(req.cookies.get(ACCESS_COOKIE)?.value)

  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  if (isProtected && !hasSession) {
    const url = req.nextUrl.clone()
    url.pathname = "/login"
    // Come back to where they were headed once signed in.
    url.searchParams.set("returnUrl", pathname)
    return NextResponse.redirect(url)
  }

  // Already signed in? Don't sit on the login page — go straight into the app
  // (the org picker is only for users with registered organizations, and the
  // apps shell re-establishes org context itself).
  if (pathname === "/login" && hasSession) {
    const url = req.nextUrl.clone()
    url.pathname = "/apps"
    url.search = ""
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  // Skip Next internals, the BFF itself, and static assets.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
