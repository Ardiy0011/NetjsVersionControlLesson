# Cross-App Handoff & Entitlements — Integration Guide

> **⚠ Superseded for implementation work.** Use
> [`.claude/skills/siba-app-integration/`](../.claude/skills/siba-app-integration/SKILL.md)
> — it records what actually shipped in Siba HR. Two things below are now wrong:
> a SPA must fetch entitlements from the **portal** (`GET {PORTAL}/api/entitlements?app={slug}`,
> which verifies the bundle's signature), not from the subscription service's
> plaintext `codes/{orgId}`; and roles come from the app's **own** backend
> (`api/MyAccess`), not from JWT claim keys. This file is kept as the original
> contract write-up.

**Audience:** developers (or AI agents) implementing the *receiving* side of the
SibaSaaS portal launch inside a SaaS application — written specifically against
**SibaHrPrUI** (`HRPRUI-MAIN/SibaHrPrUI`), which is the reference implementation
for every future Siba app. Copy this file into the target app's repo and work
through it top to bottom.

**What you get when you're done:** a user who clicks an app card in the SibaSaaS
portal lands in your app with their organization context already known, your app
exchanges that organization id for its **entitlements** at the subscription
service, and your **route objects / menus only expose the modules the
organization's subscription actually covers**.

---

## 1. The contract — what the portal sends you

When the user launches your app from **My Apps**, the portal's BFF
(`/api/launch/[appId]` in SibaSaaS.UI) does two things:

1. Resolves your app's launch URL from the subscription service
   (`GET api/application/{id}/launch`, which re-checks the subscription) and
   redirects the browser to it.
2. **Sets the handoff cookie** before redirecting:

| Property   | Value |
|---|---|
| Name       | `siba_ctx` |
| Value      | **base64url-encoded JSON** (shape below) |
| `httpOnly` | **false** — your SPA may read `document.cookie` |
| `SameSite` | `Lax` (survives the top-level navigation to your app) |
| `Secure`   | production only |
| Max-Age    | 12 h (matches the access-token life) |
| Domain     | host-only on localhost (shared across ports); `.sibapps.com` in production (portal env `LAUNCH_COOKIE_DOMAIN`) |

Decoded payload:

```json
{
  "organizationId": "3f2b9c1e-…",   // the org the user launched as  → your X-OTAG
  "userId":         "a1b2c3-…",     // auth-service user id (JWT "sid" claim)
  "userName":       "ada@acme.com",
  "applicationId":  "9e8d7c-…",     // YOUR app's id in the subscription service catalog
  "issuedAt":       "2026-07-22T13:00:00.000Z"
}
```

**The cookie carries NO token.** It is context, not credentials — never grant
access from it directly. To actually sign the user in, exchange their portal
session for one of your own (next section); `siba_ctx` tells you *which
organization* they launched as.

### 1a. Signing the user in — the session handoff

A launched app must NOT show its own login form: the user just authenticated in
the portal. Exchange that session:

```http
GET {PORTAL_ORIGIN}/api/auth/handoff      credentials: include
```

```jsonc
{ "state": true, "data": {
    "accessToken": "eyJ…",     // the user's auth-service JWT
    "refreshToken": "…",
    "username": "ada@acme.com",
    "organisationId": "3f2b9c1e-…",
    "user": { /* full UserReadDto — drives your profile/menus */ } } }
```

The payload is shaped like the auth service's `LoginResult`, so it drops
straight into your existing session store (in SibaHR:
`tokenUtil.setTokenReponse(data)` + `userManagementUtil.setUserData(data.user)`).

Rules that make this safe — respect them:
- Your origin must be in the portal's `SAAS_APP_ORIGINS` allowlist; the token is
  echoed only to that origin, never `*`.
- It works because the browser sends the portal's httpOnly session cookie, which
  it only does when your app is **same-site** with the portal (same registrable
  domain — the port is irrelevant). A third-party site cannot trigger it.
- Nothing new is minted and an expired portal session is refused (401) — then,
  and only then, fall back to your own login.
- Do the exchange **before your first render**, so route/menu gates evaluate
  against a real session instead of flashing the login page.

---

## 2. The entitlements API — subscription service

Base URL (dev): `http://localhost:5227/` · All responses use the envelope
`{ state: bool, message: string, data: T }`.

**Auth:** every endpoint requires `Authorization: Bearer <JWT>` issued by the
Siba auth service. The tenant filter enforces that the token's `Organization`
claim **equals the organizationId you ask about** (platform admins excepted) —
so establish your user's session **scoped to `siba_ctx.organizationId`** first
(the auth service login accepts `organizationId`; there is also
`POST api/account/switch/organization`). A mismatch returns 403.

### Endpoints, simplest first

| Purpose | Endpoint |
|---|---|
| Raw entitlement codes (what the UI wants) | `GET api/entitlements/codes/{organizationId}` → `data: string[]` |
| One code check | `GET api/entitlements/validate/{organizationId}/{code}` → `data: bool` |
| "Is this org subscribed to my app at all?" | `GET api/entitlements/check-access/{organizationId}/{applicationId}` → `data: bool` |
| Full signed bundle (for backends) | `POST api/entitlements/generate` |

`POST api/entitlements/generate` body:

```json
{ "organizationId": "…", "applicationFilter": "hr", "includeExpired": false, "clientId": "sibahr" }
```

returns `data`:

```json
{
  "encryptedData": "…",      // AES-256 payload (codes, apps, MaxUsers seat cap)
  "hash": "…",               // HMAC-SHA256 over the payload
  "issuedAt": "…", "expiresAt": "…",   // bundle valid 24 h
  "organizationId": "…",
  "applications": ["hr"],    // unencrypted app slugs
  "entitlementCount": 12
}
```

Only a backend holding `ENTITLEMENTS_ENCRYPTION_KEY` / `ENTITLEMENTS_SIGNING_KEY`
can open `encryptedData`. **A SPA should just use `codes/{orgId}`.**

### Entitlement code format

Codes are derived from the org's **active** subscriptions → plans → plan modules
→ plan-module features:

```
{application.UrlSlug}.{module.EntitlementCode}              // module fully enabled (EnableAll)
{application.UrlSlug}.{module.EntitlementCode}.{feature}    // feature-level grant
```

e.g. for an application with `UrlSlug = "hr"`: `hr.payroll`, `hr.lms`,
`hr.performance.reviews`.

### Freshness

- Server caches an org's entitlements **5 minutes**; the cache is evicted the
  moment a subscription changes state (cancel takes effect, renewal lapses,
  upgrade). Re-fetch on app focus or every ≤5 min and you'll track reality.
- Treat a 401/403 from any service as "session or entitlement lost" → re-fetch,
  and fall back to your `AccessDenialForm`.

---

## 3. Catalog prerequisites (portal side — coordinate, don't skip)

Before the handoff can work end-to-end, the subscription service catalog must
contain your app. Whoever administers it needs to:

1. Create the **Application** row: `Name = SibaHR`, **`UrlSlug = "hr"`** (this
   prefix becomes your entitlement namespace) and the **launch URL** pointing at
   the HR app (dev: `http://localhost:3001/`, prod: your host).
2. Create **Modules** under it, one per gated area, with `EntitlementCode`
   matching the table in §5 (e.g. `hr`, `payroll`, `ess`, `performance`, `lms`,
   `workflows`, `admin`).
3. Attach modules to **SubscriptionPlans** (plan-module rows; `EnableAll = true`
   unless you want feature-level gating).
4. In production, set `LAUNCH_COOKIE_DOMAIN=.sibapps.com` on the portal so the
   cookie reaches your subdomain.

---

## 4. HR-app implementation — step by step

The steps below name real files in SibaHrPrUI and follow its existing patterns
(`@siba/utilities` `appStorage`/`tokenUtil`/`userManagementUtil`, the per-route
`allow()` engine, `filterMenuByRoles`, `RouteIndex.ts`).

### Step 1 — read the handoff cookie (new util)

Nothing in the app reads cookies today. Add
`src/Application/Utils/sibaCtx.util.ts`:

```ts
export interface SibaLaunchContext {
  organizationId: string;
  userId: string;
  userName?: string;
  applicationId: string;
  issuedAt: string;
}

/** Reads and decodes the portal's `siba_ctx` handoff cookie. Null when absent/garbled. */
export function readSibaCtx(): SibaLaunchContext | null {
  const raw = document.cookie
    .split("; ")
    .find((c) => c.startsWith("siba_ctx="))
    ?.slice("siba_ctx=".length);
  if (!raw) return null;
  try {
    const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "="));
    const ctx = JSON.parse(json) as SibaLaunchContext;
    return ctx.organizationId && ctx.applicationId ? ctx : null;
  } catch {
    return null;
  }
}

/** One-shot consume: read then expire, so a stale launch doesn't haunt later visits. */
export function consumeSibaCtx(): SibaLaunchContext | null {
  const ctx = readSibaCtx();
  if (ctx) document.cookie = "siba_ctx=; Max-Age=0; path=/";
  return ctx;
}
```

### Step 2 — apply the context at boot

Where the app decides between login / org-selector (the flow around
`src/Application/Pages/AuthForm/Login/Login.tsx` and
`src/Application/Pages/Multitenancy/OrganizationSelector.tsx`):

```ts
const ctx = readSibaCtx();          // do NOT consume yet — survive the login redirect
if (ctx) {
  // The org the user launched as — same slot OrganizationSelector writes
  // (OrganizationSelector.tsx:136-137), which axiosBaseQuery sends as X-OTAG.
  appStorage.sesSet("xxx-xrg", ctx.organizationId);
}
```

- **Not signed in yet?** Run your normal login/SSO, passing
  `organizationId: ctx.organizationId` in the login request (the Siba auth
  service scopes the JWT's `Organization` claim to it). Consume the cookie
  after the session is established.
- **Already signed in to a different org?** Call the auth service
  `POST api/account/switch/organization { organizationId }`, replace the stored
  token pair, then continue.
- **Skip the OrganizationSelector page entirely** when `ctx` matched one of the
  user's orgs — that's the point of the handoff.

> ⚠️ **Module-load gotcha:** `axiosBaseQuery.ts:8-14` builds its `headers`
> object **once at import time** — a token/org set after load is not picked up.
> Either do a `window.location.reload()` after applying the context (cheapest),
> or refactor the base query to read `tokenUtil.getToken()` /
> `appStorage.sesGet("xxx-xrg")` **per request** (better; do it while you're here).

### Step 3 — fetch and cache entitlements (new util)

Add `src/Application/Utils/entitlements.util.ts` — deliberately mirrors the
shape of `userManagementUtil.getUserRoleList()` so the gating engine can use it
synchronously:

```ts
import axios from "axios";
import { tokenUtil, appStorage } from "@siba/utilities";

const SUBSCRIPTION_BASE = "http://localhost:5227/";  // add to service.ts like the other base URLs
const STORE_KEY = "siba-entitlements";               // { codes: string[], fetchedAt: number }
const TTL_MS = 5 * 60 * 1000;                        // matches the server cache window

export async function refreshEntitlements(): Promise<string[]> {
  const orgId = appStorage.sesGet("xxx-xrg");
  if (!orgId) return [];
  try {
    const res = await axios.get(
      `${SUBSCRIPTION_BASE}api/entitlements/codes/${orgId}`,
      { headers: { Authorization: `Bearer ${tokenUtil.getToken()}` } },
    );
    const codes: string[] = res.data?.state ? res.data.data ?? [] : [];
    appStorage.sesSet(STORE_KEY, JSON.stringify({ codes, fetchedAt: Date.now() }));
    return codes;
  } catch {
    return getEntitlements(); // keep the last known-good set on transient failure
  }
}

/** Synchronous read for the route/menu engine (same style as getUserRoleList). */
export function getEntitlements(): string[] {
  try {
    const raw = appStorage.sesGet(STORE_KEY);
    if (!raw) return [];
    const { codes, fetchedAt } = JSON.parse(raw);
    if (Date.now() - fetchedAt > TTL_MS) void refreshEntitlements(); // refresh in background
    return codes ?? [];
  } catch {
    return [];
  }
}

/**
 * Is a module (or feature) covered by the subscription?
 * `hasEntitlement("hr.payroll")` is satisfied by the exact code OR by a broader
 * grant ("hr.payroll" covers "hr.payroll.runs"; a bare "hr" covers everything).
 */
export function hasEntitlement(code: string): boolean {
  const codes = getEntitlements();
  return codes.some((c) => c === code || code.startsWith(`${c}.`));
}
```

Call `await refreshEntitlements()` once right after the session is established
(Step 2) and on `window` focus. Everything downstream reads synchronously.

### Step 4 — gate the route objects and menus

The app's access engine lives in three places; add the entitlement check beside
the existing role check in each. **Roles answer "may this person"; entitlements
answer "did the organization pay for it" — a route needs BOTH.**

**a) Module rail — `src/Application/Pages/mainMenuListIems.ts`**

Add an `entitlement` field to `IMenuItem` entries and extend the filter
(`getAuthorizedMainMenuListItems()`, lines ~190-197):

```ts
// each entry gains:  entitlement: "hr" | "hr.payroll" | …
const authorized = mainMenuListItems.filter(
  (item) =>
    itemAllowedByRoles(item) &&
    (!item.entitlement || hasEntitlement(item.entitlement)),
);
```

**b) Per-module `RouteObject`s** — e.g.
`src/Application/Pages/HR/HrRouteObject.tsx:351`:

```tsx
export const HrRouteObject: RouteObject = {
  path: "hr",
  // Organization not subscribed to the module? The whole subtree is a wall —
  // same AccessDenialForm the role engine already uses.
  element: hasEntitlement("hr")
    ? <HrLayout layoutMenu={{ menu, title: "HR" }} />
    : <AccessDenialForm />,
  children: [ /* unchanged — leaf `allow()` ternaries keep doing roles */ ],
};
```

Apply the same one-line wrap to each module root with its own code:
`PayrollRouteObject` → `hr.payroll`, `EssRouteObject` → `hr.ess`,
`PerformanceRouteObject` → `hr.performance`, `LMSRouteObject` → `hr.lms`,
`SibaWorkflowRouteObject` → `hr.workflows`, `AdminRouteObject` → `hr.admin`.
(Leave `UserProfileRouteObject` / `SibaHelpRouteObject` ungated — profile and
help should work for any signed-in user.)

Optionally also extend the per-file `allow()` helper so feature-level
entitlements gate leaves: `allow(path) && hasEntitlement(pathToEntitlement(path))`.

**c) The central metadata index — `src/Application/RouteIndex.ts`**

Add `entitlement?: string` to `interface RouteIndex` (line 5) and extend the
filter at line ~1283 so search / command palette / `getAccessibleModules()`
stop surfacing unsubscribed modules:

```ts
const hasAnyPermission = (route: RouteIndex) =>
  roleCheckAsToday(route) &&
  (!route.entitlement || hasEntitlement(route.entitlement));
```

Populate `entitlement` per entry from its `module` field (`module: 'HR'` →
`entitlement: 'hr'`, etc.) — mechanical, ~130 entries.

### Step 5 — suggested module → entitlement mapping (seed the catalog with the same values)

| App area (route object) | Entitlement code |
|---|---|
| HR core (`HrRouteObject`) | `hr` *(or `hr.core` if you want the bare slug reserved)* |
| Payroll | `hr.payroll` |
| Self-service (ESS) | `hr.ess` |
| Performance | `hr.performance` |
| LMS | `hr.lms` |
| Workflows | `hr.workflows` |
| Admin/settings | `hr.admin` |
| Profile, Help | *(ungated)* |

The left column is your code; the right column is exactly what the subscription
service emits when the catalog's `Application.UrlSlug = "hr"` and each module's
`EntitlementCode` is the suffix. Keep them identical and `hasEntitlement()`
just works.

---

## 5. End-to-end sequence

```
Portal (SibaSaaS.UI)                      HR app (SibaHrPrUI)                 Subscription svc (:5227)
────────────────────                      ───────────────────                 ────────────────────────
user clicks HR card
  └─ GET /api/launch/{appId}
       ├─ verifies subscription ────────────────────────────────────────────► api/application/{id}/launch
       ├─ Set-Cookie: siba_ctx={org,user,app}
       └─ browser navigates ────────────► app boots
                                            ├─ readSibaCtx()
                                            ├─ sesSet("xxx-xrg", ctx.organizationId)
                                            ├─ login/SSO scoped to that org (auth svc)
                                            ├─ refreshEntitlements() ───────► GET api/entitlements/codes/{orgId}
                                            │                                  (Bearer token, org claim must match)
                                            │◄────────────────────  ["hr","hr.payroll","hr.lms"]
                                            ├─ route objects + menus + RouteIndex
                                            │    filter on hasEntitlement(...)
                                            └─ user sees ONLY subscribed modules
```

---

## 6. Definition of done — test checklist

- [ ] Launch from the portal on localhost (portal :3000, HR :3001 — the
      host-only cookie crosses ports) lands in the HR app with **no org
      selector** and the correct `X-OTAG` on API calls.
- [ ] Org subscribed to a plan containing only `hr` + `hr.payroll`: the module
      rail shows HR and Payroll only; deep-linking `/lms/...` renders
      `AccessDenialForm`; command-palette search doesn't surface LMS pages.
- [ ] Cancel the subscription in the portal (period end passes / admin cancel):
      within ≤5 min the HR app's entitlements refresh and the module locks.
- [ ] A user whose token is scoped to org A cannot fetch org B's codes (403
      from the tenant filter).
- [ ] Opening the HR app directly (no cookie) still works — normal login +
      org selector, entitlements fetched after selection.
- [ ] `siba_ctx` absent/garbled/expired never crashes boot (`readSibaCtx`
      returns null; flow degrades to the direct-open path).

---

## 7. Facts you'll need again (quick reference)

- Cookie: `siba_ctx`, base64url JSON, not httpOnly, SameSite=Lax, 12 h.
- Codes endpoint: `GET {sub}/api/entitlements/codes/{orgId}` (Bearer; org claim must match).
- Code shape: `{urlSlug}.{module}` or `{urlSlug}.{module}.{feature}`.
- Server entitlement cache: 5 min, evicted on any subscription state change; signed bundle valid 24 h.
- Seat cap rides in the encrypted bundle (`MaxUsers`) — enforced by the auth service at member-add time; the UI doesn't need it.
- Dev ports: portal `:3000`, subscription `:5227`, auth `:5278` (+ `/auth` path base), HR dev server `:3001`.
- Portal prod env: `LAUNCH_COOKIE_DOMAIN=.sibapps.com`.
