import "server-only"

/**
 * Every backend URL the SERVER calls — one file, no environment variables in
 * any deployed build.
 *
 * The browser-side counterpart is `services/service.ts`; this is its mirror for
 * server-to-server calls. These values are deliberately NOT NEXT_PUBLIC and are
 * never sent to the client: the browser only ever talks to this app's own
 * origin (`/sibaapps/api/*`), and the BFF forwards from there.
 *
 * ── Why no environment variables ─────────────────────────────────────────────
 * These used to be read from `process.env` with code defaults, set in web.config
 * <appSettings> (iisnode promotes those into the node process). That gave three
 * places to state one fact — web.config, `.env.development.local`, and the
 * fallback here — and the ones that win are invisible in source. A stale
 * `.env.development.local` pointing at an old auth service silently beat the
 * correct default for every developer who had the file. The URLs now live here,
 * in code, reviewed like code.
 *
 * TRADE-OFF, worth knowing before you edit: changing a URL is now a rebuild and
 * redeploy, not a web.config edit plus an app-pool recycle. That is the price of
 * having one source of truth.
 *
 * ── The development escape hatch ──────────────────────────────────────────────
 * `devOverride` below re-admits `process.env`, but ONLY when NODE_ENV is not
 * "production". Deployed builds cannot be influenced by an env var at all, which
 * is the guarantee this file exists for; local work can still point at the
 * services on :5278 / :5227 via `.env.development`.
 *
 * Without the hatch, `next dev` silently authenticates against the DEPLOYED auth
 * service — a different identity store — so every account that only exists
 * locally answers "Invalid user name or password" with nothing to suggest the
 * cause is which host was called.
 *
 * ── The `api/` segment ───────────────────────────────────────────────────────
 * Both services route every controller under `api/` ([Route("api/[controller]")]),
 * so every upstream URL is {service}/api/{route}. WHERE that segment is written
 * differs between the two, and the difference is load-bearing:
 *
 *   · AUTH — the segment lives HERE, in the base. Call sites append the bare
 *     route (`${AUTH_SERVICE_URL}account/login`, `${AUTH_SERVICE_URL}Account/profile`),
 *     which is how all ~25 of them are written.
 *   · SUBSCRIPTION — the segment lives at the CALL SITES, all 16 of which
 *     already write it (`${SUBSCRIPTION_SERVICE_URL}api/application/…`), so the
 *     base stops at the service root.
 *
 * Moving `api/` in either direction silently 404s every call on that side.
 */
const trailingSlash = (u: string) => (u.endsWith("/") ? u : `${u}/`)

/**
 * The deployed URL, unless a development-only env override replaces it.
 *
 * In a production build the `override` argument is never consulted, so a stale
 * or missing `.env` on a build machine cannot change where a deployed app points
 * — the failure this file was written to eliminate.
 *
 * An override must follow the same `api/` placement rule as the value it
 * replaces (see below): carry the segment for AUTH, omit it for SUBSCRIPTION.
 */
const devOverride = (deployed: string, override: string | undefined) =>
  trailingSlash(process.env.NODE_ENV === "production" ? deployed : override ?? deployed)

/**
 * Auth service. Verified live: `…/authserviceapi/account/login` 404s while
 * `…/authserviceapi/api/account/login` answers the login envelope — hence the
 * `api/` in the base here.
 *
 * NOT `sibapps.com/authcore/`. That is an older auth service which is still up
 * and still answers `api/account/login`, so pointing at it fails quietly — stale
 * behaviour and missing `AuthN/*`, `Account/profile` and organization routes,
 * rather than an obvious 404.
 */
export const AUTH_SERVICE_URL = devOverride(
  "https://sibapps.com/authserviceapi/api/",
  process.env.AUTH_SERVICE_URL,
)

/**
 * Subscription service. Spelled "subcriptionserviceapi" — no "s" after "sub".
 *
 * That is the deployed IIS application's actual name, verified live 2026-08-03:
 * this URL answers `401` with `WWW-Authenticate: Bearer` and an app-issued
 * `X-Correlation-ID`, while the correctly-spelled "subscriptionserviceapi" is an
 * IIS 404 HTML page — no such application exists at that path. Correcting the
 * typo here breaks production unless the IIS application is renamed to match.
 */
export const SUBSCRIPTION_SERVICE_URL = devOverride(
  "https://sibapps.com/subcriptionserviceapi/",
  process.env.SUBSCRIPTION_SERVICE_URL,
)

/**
 * Origins permitted to exchange a portal session at `/api/auth/handoff`.
 *
 * The deployed sibling apps are same-origin with the portal (both are IIS
 * sub-applications of sibapps.com), so one production origin covers them; the
 * localhost entries are what a sibling app runs on during development.
 */
export const SAAS_APP_ORIGINS = [
  "https://sibapps.com",
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:3002",
  // SibaBI's Vite dev server (strictPort in its frontend/vite.config.ts, so it is
  // always this port or the dev server refuses to start).
  "http://localhost:5290",
  // SibaCRM's Vite dev server (frontend/vite.config.ts server.port = 7000).
  "http://localhost:7000",
]

/**
 * Cookie `domain` for the `siba_ctx` launch-context cookie, or undefined for a
 * host-only cookie.
 *
 * Deployed, `.sibapps.com` lets sibling apps on other subdomains receive it. On
 * localhost the host-only default already spans ports, and a domain attribute
 * would only break it.
 */
export const LAUNCH_COOKIE_DOMAIN: string | undefined =
  process.env.NODE_ENV === "production" ? ".sibapps.com" : undefined

/** Cookie names holding the token pair. httpOnly — unreadable from JS. */
export const ACCESS_COOKIE = "siba_at"
export const REFRESH_COOKIE = "siba_rt"

/**
 * Cookie options. `secure` is off on plain-HTTP localhost or the browser would
 * silently drop the cookie (the bug that bit the old `.sibapps.com` cookies).
 */
export const cookieOptions = (maxAgeSeconds: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: maxAgeSeconds,
})

export const ACCESS_MAX_AGE = 60 * 60 * 12 // 12h — matches the auth service's token life
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7 // 7d
