# Gating: entitlements and roles

Two questions, two answers, two failure modes. Getting them confused is the most
expensive mistake in this integration.

> **Entitlements** answer *"did the organization pay for this?"* — they come
> from the portal, and they gate **modules**.
> **Roles** answer *"may this person do this?"* — they come from **your own
> backend**, and they gate **screens**.
>
> A route needs BOTH.

---

## 1. Why roles moved into your app

Roles used to come out of the JWT: the auth server stamped each one as its own
claim key and a shared utility read them straight off the token. That works when
one identity store owns one application. It does not survive your app becoming
a SaaS sub-application, where **each organization must grant its own people
access to its own modules without an operator editing anything in the auth
server**.

So authorization moved into the app. The token still answers *who is this
person* — authentication is unchanged. Your backend answers *what may they do
here*.

HR exposes this as `GET {yourBackend}/api/MyAccess` (sent with `Authorization:
Bearer` **and** the `X-OTAG` tenant header):

```jsonc
{ "state": true, "data": {
    "roles":       ["HR", "Payroll"],
    "permissions": ["HR.Settings.Employee:CREATE", "HR.Settings.Employee:READ"],
    "organizationHasNoRoleAssignments": false
} }
```

Build the same endpoint in your app's backend, plus the in-app admin screens
that manage **Domains → Roles → Permissions** and assign role permissions
(HR's live at `/system/admin/access/management/*`). That admin surface is what
makes the app self-serve per organization.

**→ [`myaccess-backend.md`](myaccess-backend.md) is the build guide** — data
model, both endpoints, the security rules, and the schema traps, taken from
HR's shipped `MyAccessController`.

### `organizationHasNoRoleAssignments` and the bootstrap claim

Distinct from "this user has no roles", which is ordinary. **Zero assignments
across the whole tenant** means provisioning never seeded an owner — nobody can
grant anything, because the screens that would fix it are themselves behind a
role. The first user in from the portal would see an empty application with no
way out.

So when the server reports it, the client immediately calls
`POST api/MyAccess/bootstrap` to claim the first administrator. The server takes
the user id from the token and ignores anything the client sends about identity;
it refuses the instant any assignment exists, so it runs once per organization
and is a no-op on every later sign-in. A refusal is normal (two tabs racing) —
fall back to a normal read.

---

## 2. The failure-mode asymmetry — do not "fix" it

```
Entitlements: never fetched  → hasEntitlement() returns TRUE   (fail OPEN)
              fetched, empty → hasEntitlement() returns FALSE  (fail CLOSED)
Roles:        never fetched  → getRoleList() returns []        (fail CLOSED)
```

They differ because the questions differ. *"Did the organization pay for this"*
defaults to **yes** when unknown, because the alternative punishes a paying
customer for someone else's outage — a portal blip must not strip a customer's
modules mid-session. *"May this person do this"* defaults to **no** when
unknown, because the alternative hands an unknown user the run of the
application.

This is why `getEntitlements()` returns `string[] | null` — `null` meaning
*never fetched this session* is a distinct state from `[]` meaning *the org owns
nothing*, and only the second one walls. `getRoleList()` returns `[]`, never
`null`, precisely so an unknown role set walls everything.

---

## 3. Both caches read synchronously

Route objects, the module rail and the route index evaluate their gates at
**module-evaluation time** — they cannot `await`. So both utilities follow the
same shape:

- fetch once, right after the session exists (login, portal handoff, org
  selection) and again on `window` focus;
- write `{ values, fetchedAt }` into **session storage** (survives reloads
  within the tab, dies with the browser — which is what you want, since a new
  browser session should re-authenticate);
- expose a **synchronous** reader that returns the cached value and fires a
  background refresh once past the 5-minute TTL (matching the server's
  entitlement cache window).

Because of this, the handoff must complete *before the first render* — see
SKILL.md §3.2. That is the whole reason boot is awaited.

---

## 4. Entitlement matching

```ts
hasEntitlement("core")            // → true if the org's plan includes {slug}.core
hasEntitlement("payroll.runs")    // → satisfied by {slug}.payroll OR {slug}.payroll.runs
```

Three rules, all in `templates/entitlements.util.ts`:

1. **Re-qualify onto one slug constant.** Call sites cannot reliably know the
   catalog slug — the catalog owns it. `qualify()` strips whatever leading
   segment a call site wrote and re-prefixes `APP_SLUG`, so a slug change is a
   one-line edit instead of a hunt through every gate. This is not premature
   abstraction: HR shipped gates written `hr.*` against a catalog slug of
   `sibahr`, and *every module walled* for paying customers.
2. **A broader grant covers a narrower request.** `{slug}.payroll` satisfies a
   request for `{slug}.payroll.runs`.
3. **Compare case-insensitively.** `entitlementCode` in the catalog is free
   text; "Core" typed into an admin form must satisfy a gate written `core`.

---

## 5. Where the gates go — three places

### a) The module rail / main menu

Add an `entitlement?: string` field to your menu item type, plus a
`locked?: boolean` the filter sets. Then:

```ts
function filterMenuByRoles(items, userRoles) {
  return items.map((item) => {
    const children = item.items ? filterMenuByRoles(item.items, userRoles) : undefined;
    if (!canSee(item.roles, userRoles)) return null;            // role miss → HIDE
    if (item.entitlement && !hasEntitlement(item.entitlement))
      return { ...item, items: children, locked: true };        // entitlement miss → LOCK
    return { ...item, items: children };
  }).filter(Boolean);
}
```

**The asymmetry is intentional and it is good UX.** A role miss hides the item —
that screen is none of this person's business. An entitlement miss keeps it
**visible with a lock badge** — the rail shows the customer what their plan
doesn't cover, which is how they discover there is more to buy.

### b) Module route objects

One line at each module root. The subtree becomes a wall:

```tsx
export const PayrollRouteObject: RouteObject = {
  path: "pr",
  element: hasEntitlement("payroll")
    ? <PrLayout layoutMenu={{ menu, title: "PAYROLL" }} />
    : <SubscriptionWall moduleName="Payroll Management" />,
  children: [ /* leaf allow() ternaries keep doing roles */ ],
};
```

Leaves keep their existing role check:

```tsx
{ path: "settings/employee/type",
  element: allow("settings/employee/type") ? <EmployeeTypeForm /> : <AccessDenialForm /> }
```

**Two different walls, deliberately.** `SubscriptionWall` says *"not in your
plan — ask your administrator to upgrade in the SibaSaaS portal"*.
`AccessDenialForm` says *"you may not use this"*. Showing the wrong one sends
the customer to the wrong person.

Leave profile and help **ungated** — they must work for any signed-in user.

### c) The central route index (search / command palette)

If your app has a metadata index driving search or a command palette, filter it
on both, or unsubscribed modules keep surfacing in search results:

```ts
const isEntitled = (route) => {
  const code = route.entitlement ?? moduleToEntitlement(route.module);
  return !code || hasEntitlement(code);
};

export const ApplicationRoutes = BaseApplicationRoutes
  .filter((r) => hasAnyPermission(r.permissions) && isEntitled(r));
```

Default the code from the route's `module` label with an explicit
`entitlement` field winning — that saves hand-editing ~130 entries, and
`undefined` means ungated:

```ts
const moduleToEntitlement = (moduleName) => {
  const m = moduleName.toLowerCase();
  if (m === "home" || m === "help" || m.startsWith("user profile")) return undefined;
  if (m.startsWith("payroll")) return "payroll";
  // …
};
```

---

## 6. The role-matching engine, and what admins must type

HR resolves a route path against role names, so an organization admin creating
roles must produce names that **match the route keys**. The engine (in each
`*RouteObject.tsx`) does, in order:

1. **grant-all** — a role in `SUPER_ROLES` (`global`, `admin`, `superadmin`,
   normalized) opens everything;
2. **wildcard** — `hr.settings.*` covers `/hr/settings` and every descendant.
   Path → key is `/hr/settings/employee/type` → `hr.settings.employee.type`;
3. **tail match** — the route's last segment against the parts of each role
   name, either containing the other.

Normalization lowercases and strips non-alphanumerics (dots and `*` survive in
role patterns), so `HR Settings` and `hr.settings` are the same thing.

**Tell your admins the naming convention** — it is the contract between the
role-management screen and the route tree. Base tokens (`HR`, `Payroll`) plus
dotted wildcards (`hr.settings.*`) is what HR uses.

`getPermissionList()` / `hasPermission(domain, permission)` give the finer
`"{DomainKey}:{PermissionKey}"` grants (e.g. `HR.Settings.Employee:CREATE`) —
use those inside screens for button-level control, compared case-insensitively.

---

## 7. Linking the launched user to your app's own record

Almost every app has a domain record behind the account — HR has an Employee.
In the classic product an administrator created that record first, then typed
its code into the auth account's `Extenstion1` field. **Nothing in the SaaS flow
does that**: a user arrives from portal signup or an invitation with an account,
an organization, and `Extenstion1` empty. Every one of them hits your "no record
found" wall on their first launch.

HR's solution, which generalizes:

- **An administrator-assigned code always wins.** Read it from the JWT
  `extenstion1` claim (the robust source — it rides with the token and doesn't
  depend on a profile DTO serializing the field).
- **If there is no assigned code, DERIVE one** from the auth user id, which you
  always have (`sid` claim). HR uses `"U" + first 12 hex chars of the GUID,
  uppercased`: unique per account, contains nothing private, stable across
  sessions, short enough not to be truncated by a code column, and the `U`
  prefix keeps self-created records visibly distinct from real ones like
  `EMP001`.
- **Never write the code back to the auth account.** The auth service's
  `PUT api/User` sits behind an admin policy an ordinary member does not hold —
  it is a 403. Because the code is *derived*, the same account resolves to the
  same code on every later visit with nothing persisted in between. No
  cross-service write, nothing to get out of sync.
- **Only self-seed for accounts with no assigned code.** If an account carries
  an administrator-set code and that code finds nothing, that is a broken link
  an administrator must fix — inventing a second record hides the problem.

Whatever happens, finish in a coherent state: set an explicit "no record" flag
so the profile screen renders a real empty state rather than crashing on data
that never loaded.
