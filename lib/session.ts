import Cookies from "js-cookie"

import { ROUTES, navPath } from "@/services/service"

/**
 * Sign the user out.
 *
 * The access/refresh tokens live in httpOnly cookies, so client JS *cannot*
 * clear them — the BFF (`/api/auth/logout`) must, which also lets it tell the
 * auth service. We then clear the non-sensitive client state and hard-redirect
 * so nothing survives in memory.
 *
 * Client state cleared:
 *   - sessionStorage "user"       — the current user (@sibaui/core user.setUser)
 *   - sessionStorage "ouid"       — the selected organization (org-select)
 *   - sessionStorage "consent-ok" — the cached legal-consent pass
 *   - sessionStorage "oau"        — legacy pre-BFF token store (belt and braces)
 *   - the legacy "jwtToken" / "orgId" cookies
 */
export async function signOut(redirectTo: string = "/login"): Promise<void> {
  if (typeof window === "undefined") return

  // NO "put me back where I was" record is kept, and that is deliberate.
  //
  // Signing out used to stash the current page, and the next sign-in within an
  // hour resumed it. It read well in isolation and was wrong in practice: the
  // usual reason to sign out of a sub-app is to go and use a DIFFERENT one, so
  // resuming dropped the user straight back into the app they had just
  // deliberately left, and switching apps took two sign-outs.
  //
  // Sign-out now always lands on the normal destination for who you are. An
  // explicit `returnUrl` (the middleware's bounce) still wins — that is a
  // request, not a guess. See routeAfterSignIn in lib/enter-app.ts.

  try {
    // Must come first: only the server can drop the httpOnly cookies.
    await fetch(ROUTES.logout, { method: "POST" })
  } catch {
    /* best-effort — still clear locally and redirect */
  }

  try {
    window.sessionStorage.removeItem("oau")
    window.sessionStorage.removeItem("user")
    window.sessionStorage.removeItem("ouid")
    // Otherwise the next user in this tab would inherit a "consented" session.
    window.sessionStorage.removeItem("consent-ok")
  } catch {
    /* sessionStorage may be unavailable — ignore */
  }

  // Legacy cookies from the pre-BFF flow; harmless if absent.
  Cookies.remove("jwtToken", { domain: ".sibapps.com" })
  Cookies.remove("jwtToken")
  Cookies.remove("orgId")

  window.location.href = navPath(redirectTo)
}
