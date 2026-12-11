"use client"

import { useEffect, useState } from "react"
import { storage, user as sibaUser } from "@sibaui/core"

import { ROUTES } from "@/services/service"

/**
 * "Is this user a platform administrator?" — for RENDERING ONLY.
 *
 * Never an access decision. Every admin endpoint is enforced by the services
 * (`[Authorize(PlatformAdmin)]` on the subscription service), and the admin
 * pages already handle their own 403. This exists so an administrator does not
 * have to know a URL by heart to reach a screen they are entitled to.
 *
 * Answered from the BFF session, which decodes the access-token cookie — the
 * same token the services will judge, so the rail cannot disagree with what the
 * user can actually open.
 */

/** Cached per tab so navigating between pages doesn't re-ask on every mount. */
const CACHE_KEY = "siba:is-platform-admin"

function cached(): boolean | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY)
    return raw === null ? null : raw === "true"
  } catch {
    return null
  }
}

/**
 * The auth service's user record, stored at sign-in, carries `isAdmin` too.
 *
 * Used only as an opening guess so an admin's first paint after signing in
 * already has the rows, instead of popping them in a moment later. The fetch
 * below still runs and still wins — this value comes from sessionStorage, which
 * the user can edit, and showing someone a link they'll get a 403 from is the
 * worst case either way.
 */
function hint(): boolean | null {
  if (typeof window === "undefined") return null
  try {
    const u = (sibaUser.getUser?.() ?? storage.getJsonSession("user")) as
      | { isAdmin?: boolean }
      | null
    return typeof u?.isAdmin === "boolean" ? u.isAdmin : null
  } catch {
    return null
  }
}

/**
 * Ask the BFF, and cache the answer for the tab.
 *
 * Shared with `routeAfterSignIn`, which needs the same answer before any UI
 * exists to hang a hook off.
 *
 * Returns NULL — never throws — when the probe itself fails, which is not the
 * same as "not an admin". Callers decide: the hook keeps whatever it opened
 * with, because a network blip is not a demotion; sign-in routing treats it as
 * false and sends the user to the ordinary landing page.
 */
export async function fetchIsPlatformAdmin(): Promise<boolean | null> {
  try {
    const res = await fetch(ROUTES.session, { headers: { "Content-Type": "application/json" } })
    const json = await res.json().catch(() => null)
    // A 401 here means the session lapsed, not "not an admin" — but either way
    // the affordances must go, and the next navigation will bounce to login.
    const value = Boolean(json?.state && json.data?.isAdmin)
    try {
      window.sessionStorage.setItem(CACHE_KEY, String(value))
    } catch {
      /* sessionStorage may be unavailable — the value still applies here */
    }
    return value
  } catch {
    return null
  }
}

/**
 * Whether to show platform-admin affordances.
 *
 * Starts false on the server and on the first client render so hydration
 * matches, then settles after mount. False while unknown, deliberately: a rail
 * that shows admin rows to everyone for an instant is worse than one that shows
 * them a beat late.
 */
export function usePlatformAdmin(): boolean {
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let cancelled = false

    const known = cached() ?? hint()
    if (known !== null) setIsAdmin(known)

    void (async () => {
      const value = await fetchIsPlatformAdmin()
      // null = the probe failed. Leave whatever we opened with.
      if (!cancelled && value !== null) setIsAdmin(value)
    })()

    return () => {
      cancelled = true
    }
  }, [])

  return isAdmin
}
