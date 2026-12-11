# SaaS Implementation for Apps

> **⚠ Superseded for implementation work.** Use
> [`.claude/skills/siba-app-integration/`](../.claude/skills/siba-app-integration/SKILL.md)
> — same material, corrected and expanded. Differences that matter: entitlements
> are fetched from the **portal** (`/api/entitlements?app={slug}`), not from the
> subscription service directly (§3.7 below); roles now come from the app's own
> backend `api/MyAccess` and fail **closed** while entitlements fail **open**;
> the mount path is whatever the app is deployed under (HR ships `/sibaHrSaas`,
> not `/sass/{slug}`); and `Application.launchUrl` is now a first-class catalog
> field, with `AppLaunchUrls:{slug}` as the fallback. This file is kept as the
> original build-sheet.

**How a SaaS application is wired into the SibaSaaS portal.** This is the
build-sheet: follow it to make a new app behave exactly like **Siba HR**, which
is the reference implementation (`HRPRUI-MAIN/SibaHrPrUI`).

The goal for the user is simple: *they click the app card in the portal and they
are already inside the app.* No second login, no second organisation choice. If
their session dies they land back at the **portal** login and are returned to the
app they came from.

Companion: [`CROSS_APP_HANDOFF.md`](./CROSS_APP_HANDOFF.md) — the raw contract
(cookie shape, entitlement codes). This file is the how-to.

---

## 1. The flow, end to end

```
PORTAL                                   YOUR APP                         SERVICES
──────                                   ────────                         ────────
user clicks the app card
  └─ GET /api/launch/{appId}
       ├─ resolves the URL ─────────────────────────────────────────────► subscription svc
       │    AppLaunchUrls:{slug}                                          api/application/{id}/launch
       ├─ Set-Cookie siba_ctx  {org,user,app}
       └─ browser navigates ───────────► app boots
                                           ├─ 0 SHOW BRANDED SPLASH  ← required,
                                           │    "Signing you in…"       app's own brand
                                           │    (covers steps 1–6, §3.5a)
                                           ├─ 1 clear an expired token
                                           ├─ 2 read siba_ctx → pin tenant
                                           ├─ 3 exchange session ────────► PORTAL /api/auth/handoff
                                           │      ← accessToken + user           (same-site cookie)
                                           ├─ 4 load entitlements ───────► subscription svc
                                           │                                api/entitlements/codes/{org}
                                           ├─ 5 finish the app's OWN
                                           │    post-login sequence
                                           └─ 6 land on the first page (splash lifts)

session expired / browser closed:
  app ──► PORTAL /launch/{appId} (protected)
            ├─ portal session ok  → straight back into the app
            └─ portal session gone → /login?returnUrl=/launch/{appId}
                                       → after login, back into the app
```

Two cookies, two different jobs — do not confuse them:

| | `siba_ctx` | portal session cookie |
|---|---|---|
| Holds | organisation id, user id, **app id** | the portal's auth token |
| Readable by JS | yes (it is not a credential) | **no** (httpOnly) |
| Used for | knowing *which org* was launched | exchanging for your app's session |

---

## 2. Portal-side setup (once per app)

### 2.1 Catalog row — the slug is not a URL

In the subscription service's `Application` table set **`UrlSlug` to a short
name**, e.g. `hr`. It is used for two things:

* the key into `AppLaunchUrls` (below), and
* the **entitlement namespace** — codes come back as `hr.payroll`, `hr.lms`.

> Storing a full URL in `UrlSlug` (an old pattern) bypasses the config map and
> breaks entitlement prefixes. Don't.

### 2.2 Launch URL — the only place the host/port lives

`SibaSaaS.Subscription.Service/appsettings.Development.json`:

```jsonc
"AppLaunchUrls": {
  // Every SaaS app is mounted at {origin}/sass/{slug}.
  // Only the ORIGIN changes between environments.
  "hr": "http://localhost:3002/sass/hr"
}
```

Change ports/hosts here and nowhere else — no UI or app code knows the origin.

### 2.3 Allow the app to exchange sessions

`SibaSaaS.UI/.env.development`:

```bash
SAAS_APP_ORIGINS="http://localhost:3000,http://localhost:3001,http://localhost:3002"
```

Only these origins may call `/api/auth/handoff`. **Every origin listed is fully
trusted with the user's token** — first-party apps you own, nothing else.

---

## 3. App-side setup

### 3.1 Mount the app at `/sass/{app}`

The convention is `{origin}/sass/{slug}` so the portal addresses every app the
same way. In a CRA app (HR):

```jsonc
// package.json
"homepage": "/sass/hr",          // sets PUBLIC_URL, at build AND dev time
"scripts": { "start": "react-scripts start" }   // don't pin the port here
```

```tsx
// src/index.tsx
const basename = process.env.PUBLIC_URL || "/";
<BrowserRouter basename={basename}>
```

```bash
# .env — overridable from the shell: `set PORT=3001 && npm start`
PORT=3002
```

Vite/Next equivalents: `base: "/sass/{slug}"` / `basePath: "/sass/{slug}"`.

> **Gotcha that will bite you:** every hard redirect must include the base path.
> `window.location.origin + "/UserProfile"` throws the user out of the app.
> Use `window.location.origin + process.env.PUBLIC_URL + "/UserProfile"`.
> There were 8 of these in HR.

### 3.2 Read the launch context

`src/Application/utils/sibaCtx.util.ts` (copy it):

```ts
export interface SibaLaunchContext {
    organizationId: string;
    userId: string;
    userName?: string;
    applicationId: string;
    issuedAt: string;
}

export function readSibaCtx(): SibaLaunchContext | null {
    const raw = document.cookie.split("; ")
        .find((c) => c.startsWith("siba_ctx="))?.slice("siba_ctx=".length);
    if (!raw) return null;
    try {
        const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
        const json = atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "="));
        const ctx = JSON.parse(json) as SibaLaunchContext;
        return ctx.organizationId && ctx.applicationId ? ctx : null;
    } catch { return null; }
}

/** One-shot: read then expire, so a stale launch doesn't haunt later visits. */
export function consumeSibaCtx(): SibaLaunchContext | null {
    const ctx = readSibaCtx();
    if (ctx) document.cookie = "siba_ctx=; Max-Age=0; path=/";
    return ctx;
}
```

### 3.3 Exchange the portal session for your own

```ts
const PORTAL_ORIGIN = process.env.REACT_APP_SIBA_PORTAL_ORIGIN || "http://localhost:3000";

export async function hydrateSessionFromPortal(): Promise<boolean> {
    const ctx = readSibaCtx();
    if (!ctx) return false;
    localStorage.setItem("siba-app-id", ctx.applicationId);   // for re-launch later
    if (tokenUtil.getToken()) return true;                    // already signed in

    const res = await fetch(`${PORTAL_ORIGIN}/api/auth/handoff`, {
        credentials: "include",                               // sends the portal cookie
        headers: { Accept: "application/json" },
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.state || !json?.data?.accessToken) return false;

    tokenUtil.setTokenReponse(json.data);                     // LoginResult-shaped
    if (json.data.user) userManagementUtil.setUserData(json.data.user);
    appStorage.sesSet("xxx-xrg", ctx.organizationId);         // tenant slot → X-OTAG
    return true;                                              // do NOT consume ctx yet
}
```

`GET {PORTAL}/api/auth/handoff` returns:

```jsonc
{ "state": true, "data": {
    "accessToken": "eyJ…", "refreshToken": "…",
    "username": "ada@acme.com", "organisationId": "3f2b…",
    "user": { /* full user record */ } } }
```

Why it is safe: allowlisted origin only; works off the portal's httpOnly cookie
which the browser sends **only because the apps are same-site** (same registrable
domain — the port is irrelevant); mints nothing new; refuses an expired session
with 401.

### 3.4 Run it BEFORE the first render

Route objects and menus evaluate their gates as they render — if the exchange is
still in flight the app flashes its login page and gates fail.

```ts
// utils/sibaBoot.ts
clearExpiredSession();     // a dead token would fake being signed in, then 401
applySibaLaunchContext();  // sync: pin the tenant slot

export async function bootSibaSession(): Promise<void> {
    try { await hydrateSessionFromPortal(); } catch { /* never block boot */ }
}
```

```tsx
// index.tsx — render only after the handoff settles
void bootSibaSession().finally(() => {
    ReactDOM.render(<BrowserRouter basename={basename}><App /></BrowserRouter>, root);
});
```

### 3.5 Finish sign-in with the app's OWN sequence — and no org selector

**Do not write a second sign-in path.** Boot stops at "authenticated"; the rest
runs through the code a manual login already uses, so employee lookup, profile
loading and landing page behave identically.

In HR this lives in `Login.tsx` as a mount effect:

```tsx
useEffect(() => {
    const ctx = readSibaCtx();

    if (!hasPortalHandoff()) {
        // No session here → the portal owns sign-in (§3.6)
        if (!tokenUtil.getToken() && !ctx) {
            const tried = sessionStorage.getItem("siba-portal-bounce") === "1";
            if (!tried) {
                sessionStorage.setItem("siba-portal-bounce", "1");  // no ping-pong
                if (redirectToPortalLogin()) return;
            }
        }
        return;
    }

    sessionStorage.removeItem("siba-portal-bounce");
    setNotificationsSuppressed(true);                       // §3.5a — no toast flashes
    void (async () => {
        const user: any = userManagementUtil.getUserSession() || {};
        const orgs = await getOrganisations();              // the app's OWN helper
        const launched = orgs.find((o) => o.organizationId === ctx!.organizationId);
        if (launched) {                                     // ← the selector is skipped
            appStorage.sesSet("xxx-xrg", `${launched.organizationId}`);
            appStorage.sesSet("brbg-bzbh", `${launched.organizationName ?? ""}`);
        }
        consumeSibaCtx();
        await refreshEntitlements();
        // Employee code rides in the JWT (`extenstion1` claim); never call the
        // lookup with a null/empty code.
        const code = employeeCodeFromToken() || user.extenstion1 || null;
        const employeeId = code ? await getAndSetEmployeeDetails(code) : null;
        sessionStorage[employeeId ? "removeItem" : "setItem"]("noEmployeeAccount", "true");
        window.location.assign(window.location.origin + process.env.PUBLIC_URL + "/UserProfile");
    })();
}, []);
```

**The organisation is never asked for twice** — it comes from `siba_ctx`; the app
only looks it up to get its *name* and confirm membership.

> **Gotcha:** RTK Query hooks (`useGetOrganizationsMutation`, …) only run inside
> React. That is exactly why this step lives in a component effect rather than in
> `sibaBoot`.

### 3.5a Make the handoff INVISIBLE — the branded splash + no toasts

The completion in §3.5 runs *on the login screen* and fires a burst of API
calls. Two things leak to the user unless you stop them, and both are jarring —
they read as "the app is erroring, then logging me in". Handling them is not
optional polish; it is part of shipping the handoff.

#### The sign-in splash is REQUIRED — and it must be the app's OWN brand

Every app that supports the launch handoff **must** ship a full-screen splash
that covers the entire completion window (and the §3.6 bounce). It is the visual
bridge between the portal and the app: the user clicks a card in the portal and
should see *this app* receiving them — not a login form, not a spinner-on-a-
button, not a blank frame. **Skipping it is not an acceptable implementation of
the handoff.**

It must be **branded for the specific application** it belongs to — the app's own
logo, name, and colours (SibaHR shows the Siba HR mark; a CRM would show the CRM
mark). A generic grey spinner is not enough; the splash is what makes the launch
feel like one continuous product.

Gate the whole screen on a **synchronously-computed** flag so the login form is
never painted for even a frame:

```tsx
const [handoffInProgress] = useState(() => {
    if (hasPortalHandoff()) return true;                 // completing a launch
    const noSession = !tokenUtil.getToken() && !readSibaCtx();
    const tried = sessionStorage.getItem("siba-portal-bounce") === "1";
    const knowsApp = !!(localStorage.getItem("siba-app-id") || process.env.REACT_APP_SIBA_APP_ID);
    return noSession && !tried && knowsApp;              // about to bounce (§3.6)
});

// …first thing in render, BEFORE the form:
if (handoffInProgress) {
    return (
        <SplashOverlay>              {/* full-screen, app's brand colours */}
            <img src={AppLogo} width={160} alt="Siba HR" />   {/* THIS app's logo */}
            <Spinner />
            <div>Signing you in…</div>
        </SplashOverlay>
    );
}
```

> **Gotcha we hit:** the logo is usually an imported image **URL (a string)**, so
> render it as `<img src={AppLogo} />`. Writing `<AppLogo />` makes React try to
> create a DOM tag named after the file path — `InvalidCharacterError` at runtime.
> CRA won't type-check this away, so it only surfaces when the splash renders.

The splash stays up until the completion's final `window.location.assign` — a full
navigation — so there's no flicker between splash and app.

#### Mute the API toasts for the window

The API layer toasts on every call (success growls, and 401/403/500 error toasts
— see the base query). During the handoff those are internal noise. Add a
module-level mute the base query consults, and wrap the handoff window:

```ts
// notificationGate.ts — plain flag, read synchronously outside React
let suppressed = false;
export const setNotificationsSuppressed = (v: boolean) => { suppressed = v; };
export const notificationsSuppressed = () => suppressed;

// in axiosBaseQuery.ts, gate EVERY Show*/growl call:
const ShowErrorNotification = (m) => !notificationsSuppressed() && RawShowErrorNotification(m);
```

Turn it on at handoff start. The completion ends in a full navigation, which
re-boots with the mute back off — so normal in-app toasts are unaffected.

On any failure, still navigate into the app (the session is valid); don't strand
the user on the splash or show a scary toast — the destination renders its own
empty state (see §3.5's resilient completion).

### 3.6 Expired session → the portal, then back

Your app does not own sign-in. When there is no usable session, send the user to
the portal's **protected** relaunch route:

```ts
export function redirectToPortalLogin(): boolean {
    const appId = localStorage.getItem("siba-app-id") || process.env.REACT_APP_SIBA_APP_ID;
    if (!appId) return false;
    window.location.assign(`${PORTAL_ORIGIN}/launch/${appId}`);
    return true;
}
```

The portal does the rest: session still valid → straight back in; session gone →
`/login?returnUrl=/launch/{appId}` → after login the user is returned to the app.

Closing the browser clears `sessionStorage`, so the next visit naturally has no
token and takes this path.

### 3.6a Log out = SINGLE sign-out, back to the portal

Every "Log out" in the app must NOT just clear the local session and return to
the app's own root. The app runs on the **portal's** session, so:

- clearing only the app session leaves the portal cookie alive, and the
  no-session bounce (§3.6) would **silently sign the user right back in** — logout
  looks broken;
- so logout has to end the **portal** session too, then land on the portal login.

Point every logout at a small portal `/logout` page (it clears the portal cookie
same-origin — no CORS — then redirects to `/login`):

```ts
// app helper
export function redirectToPortalLogout(): void {
    try { userManagementUtil.clearUserSession(); } catch {}
    try { sessionStorage.removeItem("siba-portal-bounce"); } catch {} // no re-bounce
    window.location.assign(`${PORTAL_ORIGIN}/logout`);
}
```

```tsx
// portal: app/logout/page.tsx
useEffect(() => { void (async () => {
    try { await fetch("/api/auth/logout", { method: "POST" }) } catch {}
    window.location.replace("/login")
})() }, [])
```

Find **every** logout entry point (in HR there were three: the profile menu, the
org-selector, and the no-employee-profile view) — a stray one that goes to the
app root will loop the user straight back into the app.

### 3.7 Gate modules on entitlements

`GET {SUBSCRIPTION}/api/entitlements/codes/{organizationId}` (Bearer; the token's
org must match) returns `["hr", "hr.payroll", …]`. Cache them (5-minute server
cache) and gate with a synchronous helper so route/menu code can use it:

```ts
export function hasEntitlement(code: string): boolean {
    return getEntitlements().some((c) => c === code || code.startsWith(`${c}.`));
}
```

Then: module route roots render `<AccessDenied/>` when not entitled, menus filter
on it, and any central route index filters on it. **Roles answer "may this
person"; entitlements answer "did the organisation pay".** A route needs both.

---

## 4. Environment variables

**App**

```bash
PORT=3002                                              # overridable from the shell
REACT_APP_SIBA_PORTAL_ORIGIN=http://localhost:3000     # where the portal lives
REACT_APP_SIBA_APP_ID=<catalog app id>                 # fallback for a cold start
```

**Portal** — `SAAS_APP_ORIGINS` (§2.3), and in production
`LAUNCH_COOKIE_DOMAIN=.sibapps.com` so `siba_ctx` reaches sibling subdomains.

---

## 5. Portal/service pieces this relies on

Already built — listed so you know what exists and where.

| Piece | Location | Does |
|---|---|---|
| `GET /api/launch/{appId}` | portal BFF | resolves the URL, sets `siba_ctx` |
| `GET /api/auth/handoff` | portal BFF | exchanges the portal session (origin-allowlisted) |
| `/launch/{appId}` | portal page (protected) | re-launch + return-after-login |
| `GET api/Account/profile` | auth service | the caller's OWN user record — `api/User/{id}` is admin-gated and refuses ordinary users |
| `AppLaunchUrls:{slug}` | subscription config | slug → URL |
| `api/entitlements/codes/{orgId}` | subscription service | the org's entitlement codes |

---

## 6. Checklist for a new app

**Portal / services**
- [ ] Catalog row exists, `UrlSlug` is the short name (`crm`, not a URL), app is active.
- [ ] `AppLaunchUrls:{slug}` points at `{origin}/sass/{slug}`.
- [ ] App origin added to `SAAS_APP_ORIGINS`.
- [ ] Modules seeded with entitlement codes matching what the app checks.

**App**
- [ ] Mounted at `/sass/{slug}` (`homepage`/`base`/`basePath` + router basename).
- [ ] Every hard redirect includes the base path.
- [ ] `sibaCtx.util` copied: read / consume / hydrate / redirect-to-portal / clear-expired.
- [ ] Boot runs **before first render** and awaits the exchange.
- [ ] Sign-in completes through the app's **existing** post-login code; org selector skipped.
- [ ] No-session path bounces to `{PORTAL}/launch/{appId}` with a one-shot guard.
- [ ] **Every** logout entry point does single sign-out via `{PORTAL}/logout` (§3.6a).
- [ ] Entitlements loaded before first render and gating modules/menus.

- [ ] **Branded sign-in splash is present** and covers the whole handoff — the app's
      OWN logo/name/colours, not a generic spinner (§3.5a). Required, not optional.
- [ ] Handoff is **invisible**: no login-form flash, no success/error toasts (§3.5a).
- [ ] Portal auth and the app's backend **share one identity source** (§8).

**Test**
- [ ] Launch from portal → **the app's branded splash** shows, then lands inside the
      app — no login form, no org prompt, no toasts.
- [ ] Deep-link the app with no session → portal login → returned to the app.
- [ ] Expired token → same as above (not a fake signed-in state).
- [ ] Log out → lands on the portal login and does NOT bounce back into the app.
- [ ] The launched user's own record (employee / profile) actually resolves — see §8.
- [ ] Org with partial entitlements sees only paid modules; deep links are denied.
- [ ] Untrusted origin calling `/api/auth/handoff` → 403; no session → 401.

---

## 8. The identity must be shared — the trap that wastes a day

The handoff mints nothing; it hands the app **the portal's auth token**. Every
downstream call the app makes — its own profile, the employee record, anything
keyed to "who is this" — resolves that token against **the app backend's**
identity store. So:

> **The auth server the portal signs in against, and the auth/identity the app's
> backend trusts, must be the SAME environment.** If the portal uses auth A but
> the app's services use auth B, the handed-off user is a stranger in B — its
> user id / employee code (`extenstion1`) match nothing, and profile/employee
> lookups come back empty even though "login worked".

This bites hardest in a **split local setup**: portal → local auth (`:5278`),
but the app's backend (e.g. HR's employee service) → a remote cluster
(`mukasedev.sibapps.com`). A local test user has no employee in the remote DB,
so the profile page shows "no employee profile" — not a bug in the flow, a
mismatched identity. Fix by pointing everything at one environment:

- **Full local E2E:** point the portal's `AUTH_SERVICE_URL` (and subscription)
  at the same cluster the app's backend uses, and launch as a real user there; **or**
- **Quick local check:** set the launching user's `Extenstion1` in the portal's
  auth DB to a code that exists in the app backend's employee table; **or**
- test the whole thing on the deployed environment where they already coincide.

(Signing keys being shared across environments is not enough — a valid signature
on a token for a user the backend's DB doesn't know still resolves to nobody.)

---

## 9. Gotchas we actually hit

1. **`PUBLIC_URL` is compile-time.** Changing `homepage` needs a dev-server restart.
2. **Hard redirects drop the base path** — 8 of them in HR.
3. **RTK Query hooks can't run outside React** — hence the effect in §3.5.
4. **`api/User/{id}` is admin-gated**; use `api/Account/profile` for self.
5. **Same-site is by registrable domain, not port** — `localhost:3000` ↔
   `localhost:3002` qualifies, so the portal cookie flows in dev.
6. **An expired token is worse than none** — clear it at boot.
7. **Guard the portal bounce** or a failing handoff ping-pongs between apps.
8. **Don't consume `siba_ctx` in boot** — the sign-in sequence still needs it.
9. **Read the employee/user code from the JWT claim**, not just the profile DTO —
   it's the source that always rides with the token (§3.5).
10. **The handoff must be invisible, behind a branded splash** — the app's own
    sign-in splash is a required part of the handoff, not optional polish; form
    flash + API toasts leak unless you gate the screen and mute notifications for
    the window (§3.5a).
    - Render the logo as `<img src={AppLogo}/>`, never `<AppLogo/>` — the import is
      a URL string; the component form throws `InvalidCharacterError` at runtime,
      and CRA won't type-check it away.
11. **Shared identity across portal & app backend** — the §8 trap.
12. **Logout must be single sign-out** — clearing only the local session lets the
    no-session bounce silently sign the user back in (§3.6a). End the portal
    session too, and fix *every* logout entry point.
