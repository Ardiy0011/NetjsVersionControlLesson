/**
 * Every URL the browser calls — one file, no environment variables.
 *
 * Why no env: `NEXT_PUBLIC_*` values are inlined into the client bundle at BUILD
 * time. When a `.env` file goes missing on the build machine (which has happened
 * repeatedly here) the var inlines as the literal string `undefined` and ships a
 * bundle that fetches `undefinedapi/account/login`. It fails at runtime, in the
 * browser, with no build error. Hardcoding removes that entire failure mode.
 *
 * Where the real service hosts live: NOT here, and not in the browser. The
 * backend URLs are server-side only, as constants in `lib/bff/config.ts` — same
 * no-environment-variables rule as this file. The browser only ever talks to
 * this app's own origin.
 *
 * Two kinds of URL below:
 *   · BFF routes  (`/api/auth/*`) — this app's own route handlers.
 *   · Proxy paths (`/api/proxy/auth/`, `/api/proxy/sub/`) — same-origin passthrough
 *     to the backends. Prefer these over calling a service directly: the proxy
 *     attaches the access token from the httpOnly cookie, so the browser never
 *     holds a credential, and CORS stops being a factor.
 */

/**
 * The IIS sub-application this app is served from.
 *
 * Kept in sync BY HAND with two files that cannot import it, because both run
 * before the app's module graph exists and the deployment artifact ships no
 * source tree: `basePath` in next.config.ts, and BASE_PATH in server.js.
 * Change one, change all three.
 *

 * It has to be prepended by hand: Next rewrites `<Link>`, router navigation and
 * asset URLs, but it does NOT touch `fetch()`. A bare `fetch("/api/auth/login")`
 * escapes the sub-application and hits the parent site, which 404s.
 */
export const BASE_PATH = "/sibaapps"

/** An own-origin API route, basePath included. `apiPath("auth/login")`. */
export const apiPath = (route: string) => `${BASE_PATH}/api/${route.replace(/^\/+/, "")}`

/**
 * A file from `public/`, basePath included. `asset("/hero.png")`.
 *
 * Needed for plain `<img src>` and for CSS `url(...)`, which Next does NOT
 * rewrite — a bare `<img src="/question.svg">` escapes the sub-application and
 * 404s against the parent site, exactly like an unprefixed fetch().
 *
 * Needed for `next/image` too, for a less obvious reason. Image prefixes the
 * OPTIMIZER endpoint (`/sibaapps/_next/image?...`) but leaves `src` verbatim in
 * the `url` parameter. To serve a relative url the optimizer replays it through
 * Next's own router (next-server.js, `fetchInternalImage`), where `/hero.png`
 * matches nothing — public assets live at `/sibaapps/hero.png` — so it gets a
 * 404 HTML page, fails the content-type sniff and answers 400 "The requested
 * resource isn't a valid image". Passing `asset("/hero.png")` makes the url
 * parameter `/sibaapps/hero.png`, which resolves.
 *
 * Idempotent, so it is safe on a value that may already carry the prefix, and
 * safe to apply twice.
 */
export const asset = (path: string) =>
  path.startsWith(`${BASE_PATH}/`) || /^(https?:)?\/\//i.test(path)
    ? path
    : `${BASE_PATH}/${path.replace(/^\/+/, "")}`

/**
 * An in-app destination for a FULL-PAGE navigation, basePath included.
 * `window.location.assign(navPath("/org-select"))`.
 *
 * Required for every `window.location.*` assignment, and only those. Next
 * prefixes `<Link>`, `router.push()`, `redirect()` and middleware redirects
 * itself — but `window.location` is the raw browser API and never sees the
 * config, so a bare `window.location.assign("/org-select")` leaves the
 * sub-application and 404s against the parent site.
 *
 * Idempotent, so it is safe on a value that may ALREADY be prefixed. That case
 * is real, not defensive: anything read from `window.location.pathname` carries
 * /sibaapps, while the middleware's `returnUrl` comes from `nextUrl.pathname`,
 * which excludes it. The same variable therefore arrives in both shapes.
 *
 * Absolute URLs pass through untouched — a launched app or a payment gateway is
 * a different origin and must not be rewritten.
 */
export const navPath = (path: string) => asset(path)

/* ── Same-origin proxy prefixes (token injected server-side) ─────────────── */

/** Auth service via the proxy. Callers append e.g. `api/Account/profile`. */
export const AUTH = `${BASE_PATH}/api/proxy/auth/`

/** Subscription service via the proxy. Callers append e.g. `api/invoices/status`. */
export const SUB = `${BASE_PATH}/api/proxy/sub/`

/* ── BFF routes (this app's own handlers) ────────────────────────────────── */

export const ROUTES = {
  /** POST { username, password, code? } — exchanges credentials, sets httpOnly cookies. */
  login: apiPath("auth/login"),
  /** POST — clears the cookies and tells the auth service. */
  logout: apiPath("auth/logout"),
  /** GET — the render-only session derived from the cookie. */
  session: apiPath("auth/session"),
  /** POST — completes the WebAuthn assertion and sets the cookies. */
  passkey: apiPath("auth/passkey"),
  /** POST { organizationId } — re-mints the token for another org. */
  switchOrg: apiPath("auth/switch-org"),
  /** POST — accepts an emailed organization invitation. */
  acceptInvitation: apiPath("auth/accept-invitation"),
  /** GET — exchanges the portal session for a launched app (origin-allowlisted). */
  handoff: apiPath("auth/handoff"),
  /** POST — resolves an app's URL and stamps the launch cookie. */
  launch: (appId: string) => apiPath(`launch/${encodeURIComponent(appId)}`),
  /**
   * GET ?organizationId= — health of the org's subscribed apps and the platform.
   *
   * Not `health`: that name reads as this app's own liveness probe, and this is
   * an authenticated, tenant-scoped customer view.
   */
  serviceHealth: apiPath("service-health"),
  /** POST — the marketing contact form. */
  contact: apiPath("contact"),
  /** GET ?q=&take= — published FAQ search for the landing page. */
  faqSearch: apiPath("faq/search"),
  /** POST { faqId, helpful } — records a FAQ up/down vote. */
  faqVote: apiPath("faq/vote"),
  /** GET — the FAQ ids this visitor has already voted on. */
  faqMyVotes: apiPath("faq/my-votes"),
  /**
   * POST { messages } — the in-app assistant.
   *
   * A BFF route rather than a direct call to the model: the API key lives on
   * the server and must never be shipped to a browser. See lib/ai/config.
   */
  assistantChat: apiPath("assistant/chat"),
  /**
   * An uploaded media file, proxied same-origin from the subscription service.
   * Pass the bare file path; `media("cards/x.png")` → `/sibaapps/api/media/cards/x.png`.
   */
  media: (file: string) => apiPath(`media/${file.replace(/^\/+/, "")}`),
} as const
