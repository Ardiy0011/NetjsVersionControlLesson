# The wire contract

Everything the portal and the subscription service will say to your app, and
exactly how to read it. All Siba services answer in the envelope
`{ state: boolean, message: string, data: T }` — `state: false` with HTTP 200 is
a real thing, so check `state`, not just `res.ok`.

---

## 1. `siba_ctx` — the launch context cookie

Set by the portal's BFF (`app/api/launch/[appId]/route.ts`) immediately before
the browser navigates to your app.

| Property | Value |
|---|---|
| Name | `siba_ctx` |
| Value | **base64url-encoded JSON** |
| `httpOnly` | **false** — your SPA reads `document.cookie` |
| `SameSite` | `Lax` — survives the top-level navigation |
| `Secure` | production only (plain-HTTP localhost would silently drop it) |
| Max-Age | 12 h — matches the access-token life |
| Domain | host-only on localhost (already spans ports); `.sibapps.com` in production, from the portal's `LAUNCH_COOKIE_DOMAIN` |

Decoded:

```json
{
  "organizationId": "3f2b9c1e-…",
  "userId":         "a1b2c3-…",
  "userName":       "ada@acme.com",
  "applicationId":  "9e8d7c-…",
  "issuedAt":       "2026-07-22T13:00:00.000Z"
}
```

**It carries no token.** It is context, not credentials. Never grant access from
it directly — it removes the org-selection step and tells you which org to fetch
entitlements for, nothing more. Treat a missing, garbled or expired cookie as
"opened directly": the app must still boot normally.

Decoding is base64url → base64 → re-pad → `atob` → `JSON.parse`, all inside a
`try`. See `templates/sibaCtx.util.ts`.

**Consume it once, and not too early.** Expire it (`Max-Age=0`) only *after* the
session is established, or the MFA/selector detours that happen mid-sign-in lose
their context. A stale launch cookie must not haunt later visits.

---

## 2. `GET {PORTAL}/api/auth/handoff` — exchange the portal session

Call with `credentials: "include"`. No body, no token header — the portal
authenticates you by its own httpOnly session cookie, which the browser sends
only because your app is same-site with it.

```jsonc
{ "state": true, "message": "Success", "data": {
    "accessToken":    "eyJ…",
    "refreshToken":   "…",
    "username":       "ada@acme.com",
    "organisationId": "3f2b…",
    "user":           { /* full user record from auth api/Account/profile */ }
} }
```

Shaped like the auth service's `LoginResult` so it drops straight into your
session store.

| Status | Meaning | Do |
|---|---|---|
| 200 `state:true` | session handed over | store the token pair + user |
| 401 | no portal session, or it expired | fall through to the portal bounce |
| 403 | your `Origin` is not in `SAAS_APP_ORIGINS` | fix the portal config |

`user` may be `null` — the portal fetches it from the auth service's
`Account/profile` and treats a failure there as non-fatal. Your app must survive
that: the token's claims still identify the user.

**Why this is safe** (say this when someone asks): the caller must be on an
allowlisted origin and the token is echoed only to that origin, never `*`; it
works off a cookie a third-party site cannot cause to be sent; it mints nothing
new — it hands over the session the user already has; and an expired session is
refused.

### Claims you can rely on in that token

Decode the JWT payload yourself when you need identity before any API call:

- `sid` (fallback `nameid`) — the auth-service user id. Identical to
  `siba_ctx.userId`. The one identifier available before you know anything else.
- `Organization` — the org the token is scoped to. The subscription service's
  tenant filter compares this against any org you ask about; a mismatch is 403.
- `extenstion1` (yes, that spelling) — the account's linked app-local record
  code, if an administrator set one. Read it from the **claim**, not from a
  profile DTO that may not serialize the field.

---

## 3. `GET {PORTAL}/api/entitlements?app={slug}` — what the org bought

**Ask the portal, not the subscription service.** The subscription service
returns entitlements as an AES-encrypted, HMAC-signed bundle; opening it needs
keys that must never reach a browser — anything a SPA holds is downloadable, and
the signing key would let anyone forge entitlements for modules they never
bought. The portal is a server: it holds the keys, **verifies the signature and
the bundle's expiry**, and hands back only the plain code list.

Call it with `withCredentials: true` / `credentials: "include"`; same origin
allowlist and same session cookie as the handoff. `?app={slug}` limits the
bundle to your application's codes.

```jsonc
{ "state": true, "message": "Success", "data": {
    "codes":          ["hr.core", "hr.payroll", "hr.performance.reviews"],
    "applications":   ["sibahr"],
    "organizationId": "3f2b…",
    "expiresAt":      "2026-07-23T13:00:00Z",
    "maxUsers":       25          // seat cap; enforced by auth at member-add time
} }
```

Status handling is the part people get wrong. Two categories, and conflating
them either strips a paying customer's modules or hands out unpaid ones:

| Status | Meaning | Do |
|---|---|---|
| 400 | org has no active subscription (`[ValidSubscription]`) | **definitive**: store `[]`, wall everything |
| 404 | unknown organization | **definitive**: store `[]`, wall everything |
| 401 / 403 | session or origin problem | **transient**: keep last known-good |
| 502 | bundle failed signature or expiry check | **transient**: keep last known-good |
| 503 | portal missing `ENTITLEMENTS_*` keys — a deployment mistake | **transient**: keep last known-good |
| network error | — | **transient**: keep last known-good |

### Code format

Derived from the org's **active** subscriptions → plans → plan modules →
plan-module features:

```
{application.urlSlug}.{module.entitlementCode}              // whole module (EnableAll)
{application.urlSlug}.{module.entitlementCode}.{feature}    // feature-level grant
```

So for `urlSlug = "sibahr"`: `sibahr.payroll`, `sibahr.lms`,
`sibahr.performance.reviews`. **A bare `{urlSlug}` is never emitted** — there is
no such thing as a `sibahr` code, which is why "app core" needs its own module
(`core` → `sibahr.core`).

Matching rule: a requested code is satisfied by an exact match **or by a broader
grant** — `sibahr.payroll` covers `sibahr.payroll.runs`. Compare
case-insensitively; `entitlementCode` in the catalog is free text, so "Core"
typed into an admin form must satisfy a gate written `core`.

### Freshness

The subscription service caches an org's entitlements for **5 minutes** and
evicts the moment a subscription changes state (cancel takes effect, renewal
lapses, upgrade). Re-fetch on window focus and let the cached read trigger a
background refresh past its TTL, and you track reality within that window.

---

## 4. `GET {PORTAL}/launch/{appId}` — the re-launch page

A protected portal **page** (not an API). Send the user here whenever your app
has no usable session:

- portal session still valid → it resolves the URL, re-stamps `siba_ctx`, and
  bounces the browser straight back into your app;
- portal session gone → middleware sends them to
  `/login?returnUrl=/launch/{appId}`, and after signing in they are returned
  here and forwarded to your app.

That is what makes "log in at the portal and get sent back where you came from"
work without your app reasoning about any of it. Closing the browser clears
`sessionStorage`, so the next visit naturally has no token and takes this path.

`{appId}` is the catalog application id — the same `siba_ctx.applicationId` you
stashed in `localStorage` on the first launch, with an env var as the cold-start
fallback.

---

## 5. `GET {PORTAL}/logout` — single sign-out

A portal page that clears the portal session cookie same-origin (no CORS) and
lands on the portal login. Navigate here from every logout entry point in your
app, after clearing your own session. See `templates/sibaCtx.util.ts`
(`redirectToPortalLogout`).

---

## 6. `GET {PORTAL}/api/launch/{appId}` — what the portal does on a click

You do not call this; it is what happens on the other side of the card. Worth
knowing because its failures surface to your users:

1. Rejects with 401 if there is no portal session, 400 if no organization is
   selected.
2. Resolves your launch URL from the subscription service
   (`api/application/{id}/launch`), which re-checks the subscription.
3. **Provisioning readiness gate** — 409 while your app's provisioning row for
   that organization is not `isReady`, with `data.provisioning` of
   `"provisioning"` or `"failed"`. A subscription being Active is not the same
   fact as your app existing for that tenant. Apps with no provisioning row at
   all are treated as launchable (organizations that subscribed before
   provisioning existed).
4. Stamps `siba_ctx` and returns `{ data: { url } }` for the page to navigate to.

---

## 7. Environment

**Your app**

```bash
REACT_APP_SIBA_PORTAL_ORIGIN=http://localhost:3000   # prod: https://sibapps.com/sibaapps
REACT_APP_SIBA_APP_SLUG=<catalog urlSlug>            # the entitlement namespace
REACT_APP_SIBA_APP_ID=<catalog application id>       # cold-start fallback only
PORT=3002                                            # dev; overridable from the shell
```

`REACT_APP_SIBA_PORTAL_ORIGIN` is a **base URL, not a bare origin** — in
production the portal is mounted under a path (`https://sibapps.com/sibaapps`)
and every use appends to it. Trim trailing slashes before concatenating.

**Portal** — `SAAS_APP_ORIGINS` must contain your app's origin, and in
production `LAUNCH_COOKIE_DOMAIN=.sibapps.com`. See
[`catalog-setup.md`](catalog-setup.md).
