"use client"

/**
 * The guard on any path this app is about to navigate to on someone's say-so.
 *
 * The only caller is the login page's `returnUrl`, which arrives in the query
 * string and ends up in a full-page navigation — so a crafted link like
 * `/login?returnUrl=//evil.com` would otherwise send the user off-site
 * immediately AFTER they authenticate here: phishing with the genuine domain in
 * the address bar. Browsers treat `//evil.com` and `/\evil.com` as
 * protocol-relative URLs, which is why a bare `startsWith("/")` is not enough.
 *
 * An unsafe value is ignored rather than treated as an error; the user simply
 * gets the normal landing flow.
 *
 * This used to live in `lib/last-location.ts` alongside the sign-out resume
 * feature. That feature is gone (it fought the app-switching flow — see
 * lib/session.ts); this guard was never part of it.
 */

/** Auth pages — returning to one would just bounce the user straight back out. */
const AUTH_PATHS = ["/login", "/signup", "/register", "/logout", "/forgot-password"]

export function isSafeReturnPath(path: unknown): path is string {
  if (typeof path !== "string" || !path.startsWith("/")) return false
  if (path.startsWith("//") || path.startsWith("/\\")) return false
  return !AUTH_PATHS.some((p) => path === p || path.startsWith(p + "/") || path.startsWith(p + "?"))
}
