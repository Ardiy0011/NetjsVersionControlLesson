# Traps, and how to tell them apart fast

Everything here cost real time on the HR integration. Read the symptom table
first — most "the handoff is broken" reports are one of five things.

---

## Symptom → cause

| What you see | Almost always |
|---|---|
| Login form flashes, then the app loads | Boot not awaited before first render, or the splash flag computed asynchronously (§1, §2) |
| Login form stays; no handoff at all | Origin missing from `SAAS_APP_ORIGINS` (403), or the two apps are not same-site (§3) |
| Signed in, but every module walls with `SubscriptionWall` | `APP_SLUG` ≠ the catalog `urlSlug` (§4) |
| Signed in, menu completely empty | Roles never fetched — they fail closed by design. Check `api/MyAccess` and the `X-OTAG` header |
| Signed in, but the user's profile/employee record is empty | **Shared-identity trap** (§5) — stop and read it before debugging anything else |
| Logout returns you straight into the app | Not doing single sign-out (§6) |
| Two apps ping-ponging in the address bar | Missing one-shot bounce guard (§7) |
| Blank page, bundle 404s | Base path mismatch between `homepage` and the catalog launch URL (§8) |
| Launch returns 409 | Provisioning not ready for that org — not a bug in your app |
| `X-OTAG` header empty or stale on every call | Headers built once at module load (§9) |

---

## 1. Boot must be awaited before the first render

Route objects, the module rail and the route index evaluate their gates as the
module graph loads. If the session exchange is still in flight, the gates run
against *no session* — the app flashes its login page and every gate fails
closed. Render inside `bootSibaSession().finally(...)`.

## 2. The splash flag must be computed synchronously

`useState(() => …)` with an initializer, not `useEffect` + `setState`. With the
latter, the login form paints for one frame before the splash replaces it, and
that flash is exactly what the splash exists to prevent.

Related: the logo import is a **URL string**. `<img src={AppLogo} />`, never
`<AppLogo />` — the component form makes React create a DOM tag named after the
file path and throws `InvalidCharacterError` at runtime. CRA will not
type-check this away, so it only surfaces when the splash actually renders.

## 3. Same-site is by registrable domain, not port

`localhost:3000` ↔ `localhost:3002` **is** same-site, so the portal's httpOnly
cookie flows in dev. A different host is not, and no amount of CORS
configuration fixes it — CORS governs whether you may *read* the response, the
cookie is governed by same-site. Deployed, portal and apps are IIS
sub-applications of one host, which is why one production origin covers them.

If the handoff 403s: your `Origin` is not in `SAAS_APP_ORIGINS`. If it 401s:
there is no portal session (correct behaviour — fall through to the bounce).

## 4. The slug is whatever the catalog says, not what reads nicely

HR's catalog slug is `sibahr`. Every gate was written `hr.*`. Nothing matched,
so every module walled with a `SubscriptionWall` no matter what the org had paid
for — and it looked like a subscription bug, not a string bug.

Fix in one place: a single `APP_SLUG` constant (env-overridable) and a
`qualify()` that re-prefixes every requested code. Then a slug change is one
line, not thirteen call sites.

To confirm what you are actually receiving, log the raw `codes` array once. The
bundle's `applications` field also reports the slug the service thinks you are.

## 5. The identity must be shared — the trap that wastes a day

The handoff **mints nothing**. It hands your app the *portal's* auth token. Every
downstream call your app makes — its own profile, its domain records, anything
keyed to "who is this" — resolves that token against **your backend's** identity
store.

> The auth server the portal signs in against, and the auth/identity your app's
> backend trusts, must be the **same environment**. If the portal uses auth A
> but your services use auth B, the handed-off user is a stranger in B: its user
> id and record code match nothing, and lookups come back empty even though
> "login worked".

This bites hardest in a **split local setup**: portal → local auth (`:5278`),
app backend → a remote cluster. A local test user has no record in the remote
DB, so the profile shows "no record" — not a bug in the flow, a mismatched
identity.

Shared signing keys are **not enough**. A valid signature on a token for a user
the backend's database has never heard of still resolves to nobody.

Three ways out:

- **Full local E2E** — point the portal's `AUTH_SERVICE_URL` (and subscription)
  at the same cluster your app's backend uses, and launch as a real user there.
- **Quick local check** — set the launching user's `Extenstion1` in the portal's
  auth DB to a code that exists in your backend's table.
- **Test on the deployed environment**, where they already coincide.

## 6. Logout must be single sign-out

Your app runs on the portal's session. Clearing only the local session leaves
the portal cookie alive, and the no-session bounce immediately signs the user
back in — logout looks broken, and it is.

Clear locally → remove the bounce flag → navigate to `{PORTAL}/logout`.

Then find **every** logout entry point. HR had three: the profile menu, the
organization selector, and the no-employee-profile view. One stray logout that
goes to the app root loops the user right back in.

## 7. Guard the portal bounce

A failing handoff plus an ungated bounce is an infinite redirect between two
apps. One-shot `sessionStorage` flag, cleared the moment a handoff succeeds and
on logout.

Also gate the bounce on actually knowing which app you are: `localStorage`
`siba-app-id` (remembered from the first launch) with the env var as cold-start
fallback. Without either, fall back to the app's own login form rather than
bouncing to nowhere.

## 8. Base path

`PUBLIC_URL` is **compile-time** — changing `homepage` needs a dev-server
restart. It must equal the IIS application name and the catalog launch URL, or
the hashed bundles 404 and the page renders blank.

And **every hard redirect must carry it**:
`window.location.origin + process.env.PUBLIC_URL + "/UserProfile"`. There were
eight in HR that dropped it and threw the user out of the app.

## 9. Per-request headers

An API layer that builds its `headers` object once at import time will never see
the token or organization set afterwards — which is *always*, on a handoff. Read
them inside the request function. If you can't refactor the base query
immediately, a `window.location.reload()` after applying the context is the
cheap workaround, but fix it properly while you are in there.

## 10. Don't consume `siba_ctx` too early

Boot must not expire it: the sign-in completion still needs the organization id,
and so do the MFA and selector detours that can happen mid-sign-in. Consume it
once the session is genuinely established, in the completion path — one place,
not several.

## 11. RTK Query hooks can't run outside React

Which is why the sign-in completion lives in a component mount effect rather
than in `sibaBoot`. Boot stops at "authenticated" for this reason as much as any
other.

## 12. Guard each completion step independently

In a split environment some of those calls will hit a backend that rejects the
token. **One failure must not abort the whole completion** — otherwise the user
lands half-initialised (no tenant, no record flag) and the profile screen
crashes on data that never loaded. Wrap each step, then always finish in a
coherent state: tenant pinned if resolvable, record flag set either way, and
navigate into the app regardless. The destination renders its own empty state.

Never strand the user on the splash and never show a scary toast — at that point
the session *is* valid.

## 13. 400 is not an error

`GET /api/entitlements` answers **400** when the organization has no active
subscription and **404** for an unknown organization. Both are definitive
"entitled to nothing" — store `[]` and wall. Treating them as transient leaves a
cancelled customer with full access; treating 401/403/502/503 as definitive
strips a paying customer mid-session. See the table in
[`contract.md`](contract.md) §3.

---

## Acceptance test script

Run all of it. Several of these only fail in one direction.

1. **Happy launch** — click the card in the portal. Branded splash → inside the
   app. No login form, no org prompt, no toasts.
2. **Partial plan** — org subscribed to core + one module. The rail shows the
   rest **locked**; deep-linking an unpaid module renders `SubscriptionWall`;
   search does not surface its pages.
3. **Cancellation** — cancel the subscription in the portal. Within ≤5 min (the
   cache window) the app locks the module without a manual reload.
4. **Direct open, no session** — hit the app URL cold → bounced to the portal
   login → returned into the app afterwards.
5. **Expired token** — behaves as (4), not as a fake signed-in state that 401s
   every call.
6. **Direct open, no cookie, with a live session** — still works; normal login
   and org selection, entitlements fetched after selection.
7. **Logout** — from every entry point. Lands on the portal login and does not
   bounce back in.
8. **Fresh organization** — the first user can claim admin
   (`MyAccess/bootstrap`) rather than facing an empty app.
9. **Cross-tenant** — a token scoped to org A cannot read org B's entitlements
   (403 from the tenant filter).
10. **Hostile origin** — a page on an unlisted origin calling
    `/api/auth/handoff` gets 403; no session gets 401.
11. **Garbage cookie** — a malformed `siba_ctx` never crashes boot; the flow
    degrades to the direct-open path.
