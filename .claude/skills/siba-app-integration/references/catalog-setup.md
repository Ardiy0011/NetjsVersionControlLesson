# Catalog and configuration — do this first

None of the app-side code works until the platform knows your app exists. These
steps are done in **SibaSaaS.Admin.UI** (the admin console) and in service
config. Get the slug wrong and you will spend a day debugging gates that are
working perfectly.

---

## 1. The Application row

Admin console → **Admin → Application**. Fields that matter for integration:

| Field | Rule |
|---|---|
| `name` | display name on the App Store / My Apps cards |
| **`urlSlug`** | **lowercase letters, numbers and hyphens only** — no spaces, dots or slashes. **Immutable after creation**: the API rejects any update that changes it, and the admin form renders it read-only in edit mode |
| `launchUrl` | absolute `http(s)` URL where clicking the card sends the user. Freely editable — an app can be rehosted without its identity changing. **Blank falls back** to the service's `AppLaunchUrls:{urlSlug}` config entry |
| `isActive` | inactive apps do not launch |
| `audience` | PlanAudience: 1 = Organization, 2 = Individual, 3 = Both |
| `iconUrl` / `imageUrl` | card logo and cover art |
| `showOnLanding` + `tagline`/`cardImageUrl`/`iconKey`/`accent*` | opt-in publication to the **public marketing carousel**. Off by default — adding an app to the catalog must never silently publish it |

### The slug is three things at once, and none of them is a URL

1. the **entitlement namespace** — every code is `{urlSlug}.{module}`;
2. the key into `AppLaunchUrls` when `launchUrl` is blank;
3. the **provisioning message-bus routing key**.

That is why it is immutable. Storing a full URL in `urlSlug` (an old pattern
you may still see) bypasses the config map *and* breaks every entitlement code
prefix. Don't.

**Decide the slug once, write it down, and give it to the app team**, because
the app hardcodes it as its `APP_SLUG` constant. HR's is `sibahr` — note that
it is *not* `hr`, which is what the app's gates were originally written against.
That mismatch walled every module for paying customers until the app started
re-qualifying codes through a single constant.

---

## 2. Modules — one per gated area

Admin console → the application's **Module management**. Create one module per
area of your app you want a plan to be able to include or exclude.

| Field | Rule |
|---|---|
| `name` | display name |
| `entitlementCode` | the second segment of the code. Free text, so it is compared **case-insensitively** by the app — but keep it lowercase and short |
| `applicationId` | your app |
| `isActive`, `displayOrder` | — |

Emitted code = `{application.urlSlug}.{module.entitlementCode}`.

**There is no bare-slug code.** `sibahr` alone is never emitted, so your app's
"core" area needs its own module — HR uses `core`, gating on `sibahr.core`.

HR's set, as a shape to copy: `core`, `payroll`, `ess`, `performance`, `lms`,
`workflows`, `admin`. Profile and Help are deliberately **ungated** — they must
work for any signed-in user.

### Features — only if you need sub-module gating

Features hang off a module and emit
`{urlSlug}.{module}.{feature}`. A plan-module row with `EnableAll = true` grants
the whole module and you never need these. Reach for features only when a plan
tier really differs *inside* one module.

---

## 3. Plans

Attach modules to **SubscriptionPlans** as plan-module rows (`EnableAll = true`
unless you are doing feature-level gating). This is what an organization
actually buys, and it is the only thing that turns a module into a code.

Sanity check before blaming the app: an org on a plan containing only `core` and
`payroll` must receive exactly `["{slug}.core", "{slug}.payroll"]` from
`GET {PORTAL}/api/entitlements?app={slug}`.

---

## 4. Organization GUID parity

The **Organization row in the subscription DB must carry the same GUID** the
auth service uses for that organization. The subscription service's tenant
filter, the `siba_ctx` → membership match, and your app's `X-OTAG` tenant
resolution all assume GUID parity across the two systems. A mismatch surfaces as
a 403 from the entitlements call that looks like an auth bug and isn't.

---

## 5. Launch URL configuration

If `Application.launchUrl` is blank, the subscription service resolves the slug
through config:

```jsonc
// SibaSaaS.Subscription.Service/appsettings.{Environment}.json
"AppLaunchUrls": {
  "sibahr": "http://localhost:3002/sibaHrSaas"
}
```

The URL must include the app's **base path** — the same value as the app's
`homepage` / `base` / `basePath` and the IIS application name. Mismatch and the
hashed bundles 404 into a blank page.

This is the **only** place a host or port for your app is written. No portal
code and no app code knows the origin; change environments here.

---

## 6. Allow the app to exchange sessions

`SAAS_APP_ORIGINS` in the portal (`lib/bff/config.ts`) is the allowlist for
`/api/auth/handoff` **and** `/api/entitlements`. Add your app's origin:

```ts
export const SAAS_APP_ORIGINS = [
  "https://sibapps.com",
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:3002",
]
```

**Every origin listed is fully trusted with the user's token.** First-party apps
you own, nothing else. In production the deployed sibling apps are same-origin
with the portal (IIS sub-applications of `sibapps.com`), so one entry covers
them; the localhost entries are for development.

Note that these URLs live in **code**, not environment variables, and a
production build ignores env overrides entirely — deliberately, so a stale
`.env` on a build machine cannot repoint a deployed app. Changing one is a
rebuild and redeploy.

In production also confirm `LAUNCH_COOKIE_DOMAIN=.sibapps.com` so `siba_ctx`
reaches sibling subdomains.

---

## 7. Provisioning

If your app needs per-tenant setup (a database, a schema, seed data), it
consumes the provisioning message keyed by your `urlSlug` and writes back a
provisioning row with `isReady`. The portal's launch route **blocks the launch
with 409 until that row is ready**, so a user is never dropped into a
half-built application. Apps with no provisioning row at all are treated as
launchable, which is what keeps pre-provisioning customers working.

If you are not doing per-tenant provisioning, there is nothing to do here — just
know why a launch can 409.

---

## Pre-flight checklist

- [ ] Application row exists, `isActive`, `urlSlug` is a short lowercase name
      (not a URL) and has been **communicated to the app team verbatim**.
- [ ] `launchUrl` (or `AppLaunchUrls:{urlSlug}`) points at
      `{origin}{basePath}` and matches the app's `homepage`/`base`/`basePath`.
- [ ] One module per gated area, including a **core** module — codes match
      exactly what the app's gates ask for.
- [ ] Modules attached to the plans that should include them.
- [ ] Organization GUIDs match between the auth and subscription databases.
- [ ] App origin added to `SAAS_APP_ORIGINS`.
- [ ] Production: `LAUNCH_COOKIE_DOMAIN=.sibapps.com`.
