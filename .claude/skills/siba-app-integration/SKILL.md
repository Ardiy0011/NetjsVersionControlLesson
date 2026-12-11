---
name: siba-app-integration
description: >-
  Wire a Siba SaaS sub-application into the SibaSaaS portal so a user who clicks
  its card in My Apps lands inside the app already signed in — no second login,
  no second organization choice — and so the app's route objects, module rail
  and route index are gated by BOTH the organization's subscription
  entitlements and the app's own roles. Use when integrating a new app (CRM,
  Legal, Salvage, LPM, Docs…) with the portal, or when debugging a launch that
  shows a login form, an org selector, an empty menu, a SubscriptionWall on a
  paid module, or a logout that bounces straight back in. Triggers on: portal
  handoff, siba_ctx, /api/auth/handoff, entitlements, entitlement codes,
  UrlSlug, launch URL, AppLaunchUrls, SAAS_APP_ORIGINS, X-OTAG, MyAccess,
  role gating, RouteObject gating, single sign-out, provisioning readiness.
---

# Integrating a SaaS app with the SibaSaaS portal

The reference implementation is **Siba HR** (`SibaHrPrUI`) — the first app taken
through this end to end. Everything below is what actually shipped there, not a
proposal. When this file and an older doc disagree (`docs/CROSS_APP_HANDOFF.md`,
`docs/SAAS_IMPLEMENTATION_FOR_APPS.md` in the portal repo), **this file wins** —
those predate the entitlement fetch moving to the portal and the app-owned roles
engine.

**The outcome you are building toward:** the user clicks a card in the portal
and is *already inside your app*, in the right organization, seeing only the
modules their plan covers and only the screens their role permits. When their
session dies they land at the **portal** login and are returned to your app.

## The one-paragraph model

The portal owns **sign-in** and **what the organization bought**. Your app owns
**what a person may do once inside**. A launch hands your app the portal's
existing token (it mints nothing new), plus a small non-secret context cookie
naming the organization. Your app exchanges that for its own session, asks the
portal for the organization's entitlement codes, asks its **own** backend for
the user's roles, and gates on both.

```
PORTAL                                   YOUR APP                        SERVICES
──────                                   ────────                        ────────
click app card
  └─ GET /api/launch/{appId}
       ├─ resolve launch URL ───────────────────────────────────────────► subscription svc
       ├─ provisioning readiness gate (409 while not ready)
       ├─ Set-Cookie siba_ctx {org,user,app}   ← ids only, NOT a credential
       └─ navigate ─────────────────────► app boots
                                            ├─ 0 branded splash (required)
                                            ├─ 1 drop an expired token
                                            ├─ 2 read siba_ctx → pin tenant slot
                                            ├─ 3 exchange session ──────► PORTAL /api/auth/handoff
                                            ├─ 4 entitlements ──────────► PORTAL /api/entitlements?app={slug}
                                            ├─ 5 roles ─────────────────► YOUR backend api/MyAccess
                                            ├─ 6 app's OWN post-login sequence
                                            └─ 7 land on first page (splash lifts)
```

Two cookies, two jobs — never confuse them:

| | `siba_ctx` | portal session cookie (`siba_at`) |
|---|---|---|
| Holds | organizationId, userId, **applicationId** | the portal's access token |
| Readable by JS | yes — it is not a credential | **no** (httpOnly) |
| Used for | which org was launched, which app you are | exchanged for your app's session |

## How to use this skill

Work the phases in order. Each links to the reference that holds the detail;
read a reference **before** writing that phase's code, not after.

1. **Catalog & config** → [`references/catalog-setup.md`](references/catalog-setup.md)
   Application row, `urlSlug`, launch URL, modules, plans, `SAAS_APP_ORIGINS`.
   Nothing app-side works until this is right, and `urlSlug` is **immutable**.
2. **The wire contract** → [`references/contract.md`](references/contract.md)
   Cookie shape, every endpoint, response envelopes, and which status codes mean
   "entitled to nothing" versus "try again later".
3. **Boot & handoff** → the steps below, using [`templates/`](templates/).
4. **Gating** → [`references/gating.md`](references/gating.md)
   Entitlements + app-owned roles across route objects, menus and route index.
5. **Your backend's roles endpoint** → [`references/myaccess-backend.md`](references/myaccess-backend.md)
   `api/MyAccess` and `api/MyAccess/bootstrap` — the one piece you must build
   rather than copy, since it lives in your service against your tenant data.
   Start it early; the client half is useless without it.
6. **Verify** → [`references/traps.md`](references/traps.md)
   The failures we actually hit, and how to tell them apart quickly.

Copy the files in `templates/` into the target app and adapt the bits marked
`// ADAPT:` — your session-store helpers, your tenant slot key, your backend
base URL. Do not rewrite them from scratch: the behaviours they encode
(fail-open vs fail-closed, one-shot bounce guards, slug re-qualification) were
each paid for once already.

## Phase 3 — boot and handoff, in order

The order is load-bearing. Route objects, the module rail and the route index
evaluate their gates **at module-evaluation time**, so everything they read must
be in place before the app's module graph loads.

**3.1 Mount the app under its deployed base path.**
`package.json` `"homepage"` (CRA) / `base` (Vite) / `basePath` (Next) must equal
the path the app is actually served from — the IIS application name — and the
catalog's launch URL must point at exactly that. HR ships `/sibaHrSaas`. Then
`<BrowserRouter basename={process.env.PUBLIC_URL || "/"}>`.
**Every hard redirect must include the base path**: `window.location.origin +
process.env.PUBLIC_URL + "/…"`. There were eight of these to fix in HR.

**3.2 Run boot side-effects before the first render.**
`src/index.tsx` imports `utils/sibaBoot.ts` **first**, and renders inside
`.finally()` so the exchange has settled:

```ts
void bootSibaSession().finally(() => { ReactDOM.render(<App />, root); });
```

`sibaBoot` does three things: `clearExpiredSession()` (a dead token fakes being
signed in, then 401s every call), `applySibaLaunchContext()` (pin the tenant
slot — synchronous, so gates see it), then `await hydrateSessionFromPortal()`.

**3.3 Exchange the portal session.** `hydrateSessionFromPortal()` calls
`GET {PORTAL}/api/auth/handoff` with `credentials: "include"`. The browser sends
the portal's httpOnly cookie **only because the two apps are same-site** (same
registrable domain — the port is irrelevant, so `localhost:3000` ↔
`localhost:3002` works in dev). The response is LoginResult-shaped: feed it
straight into your session store. Remember `ctx.applicationId` in `localStorage`
— that is how a later dead session knows which app to re-launch.
**Do not consume `siba_ctx` here** — the sign-in completion still needs it.

**3.4 Finish sign-in through the app's OWN post-login code.**
Boot deliberately stops at *authenticated*. The rest — resolve the organization,
pin the tenant name, load entitlements and roles, resolve the user's app-local
record, choose a landing page — is exactly what a manual login already does, so
call the same helpers. **Do not write a second sign-in path.** In HR this is a
mount effect in `Login.tsx`; it lives in a component because RTK Query hooks
cannot run outside React.

Guard each step independently and always finish coherent: one failing call must
not abort the completion and drop the user into a half-initialised app. End with
a full `window.location.assign(...)` navigation — it re-boots with notifications
un-muted and no stale module-level state.

**Skip the organization selector.** The org came from `siba_ctx`; look it up only
to get its *name* and confirm membership. If membership can't be confirmed (the
org service rejected the token), still pin `ctx.organizationId` so `X-OTAG` is
scoped rather than blank.

**3.5 Make the handoff invisible.** Two things leak, and both read to a user as
"the app is erroring, then logging me in":

- **A branded splash is required, not polish.** Full-screen, **this app's own**
  logo, name and colours, gated on a *synchronously computed* flag so the login
  form is never painted for a single frame. It covers the completion window and
  the no-session bounce, and stays up until the final navigation.
  Render the logo as `<img src={AppLogo} />` — the import is a URL string;
  `<AppLogo />` throws `InvalidCharacterError` at runtime and no type-checker
  catches it.
- **Mute the API layer's toasts** for that window via a module-level flag the
  base query consults (`templates/notificationGate.ts`). The handoff fires a
  burst of background calls whose success or failure is an internal detail.

**3.6 The app does not own sign-in.** No usable session → send the user to the
portal's **protected** relaunch route `{PORTAL}/launch/{appId}`. Portal session
good → straight back in; gone → `/login?returnUrl=/launch/{appId}` → returned
here. Guard it with a one-shot `sessionStorage` flag, or a failing handoff
ping-pongs between the two apps.

**3.7 Logout is SINGLE sign-out.** Clearing only the local session leaves the
portal cookie alive, and 3.6's bounce silently signs the user right back in —
logout looks broken. Every logout entry point must clear locally, drop the
bounce flag, then navigate to `{PORTAL}/logout`. Find *all* of them; HR had
three (profile menu, org selector, the no-employee view).

**3.8 Build request headers per request, not at module load.** The token and the
active organization change *after* the API module loads (login, org selection,
handoff). A `headers` object built once at import time silently sends stale or
empty values. Read the token and tenant slot inside the request function.

## Phase 4 — gating, in one screen

Full detail in [`references/gating.md`](references/gating.md); the shape:

| | Entitlements | Roles |
|---|---|---|
| Question | did the **organization** pay for it | may **this person** do it |
| Source | portal `/api/entitlements?app={slug}` | your backend `api/MyAccess` ([build it](references/myaccess-backend.md)) |
| Unknown (never fetched) | **fail OPEN** | **fail CLOSED** |
| A miss in the menu | item stays **visible, locked** | item is **hidden** |
| A miss on a route | `<SubscriptionWall />` | `<AccessDenialForm />` |

Both cache in session storage with a 5-minute TTL and are read **synchronously**
by the gates, because route objects cannot await. A route needs BOTH to pass.

Do not "fix" the fail-open/fail-closed asymmetry by making the two match.
Unknown entitlements default to *yes* because the alternative punishes a paying
customer for someone else's outage. Unknown roles default to *no* because the
alternative hands an unknown user the run of the application.

**Your gates compare against `{urlSlug}.{module}` codes** derived from the
catalog. A bare `{urlSlug}` is never emitted, so HR core is `hr.core`, not `hr`.
Keep the slug in **one** constant and re-qualify every requested code through it
(`qualify()` in `templates/entitlements.util.ts`): HR's live catalog slug turned
out to be `sibahr` while every gate was written `hr.*`, and every module walled
for paying customers until that was centralised.

## Definition of done

- [ ] Launch from the portal → app's **branded splash** → inside the app. No
      login form, no org prompt, no toast flashes.
- [ ] Deep-link the app with no session → portal login → returned to the app.
- [ ] Expired token behaves as no session, not as a fake signed-in state.
- [ ] Logout lands on the portal login and does **not** bounce back in.
- [ ] Org with partial entitlements: unpaid modules show locked in the rail,
      render `SubscriptionWall` on deep-link, and are absent from search.
- [ ] Cancel the subscription → within ≤5 min the app locks the module.
- [ ] A user with no roles sees an empty-but-coherent app, not a crash; the
      first user in a fresh organization can claim admin (`MyAccess/bootstrap`).
- [ ] Untrusted origin calling `/api/auth/handoff` → 403; no session → 401.
- [ ] The launched user's own app-local record actually resolves — if it doesn't,
      read the shared-identity trap in [`references/traps.md`](references/traps.md)
      before debugging anything else.
