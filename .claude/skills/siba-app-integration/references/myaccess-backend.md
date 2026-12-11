# Building `api/MyAccess` in your backend

The one piece of this integration you cannot copy-paste, because it lives in your
own service against your own tenant database. This is the shipped Siba HR
implementation (`SibaHR.Setup.Api/Controllers/MyAccessController.cs`) with the
reasoning intact — build the same shape.

**What it is for:** one call, made once at sign-in, that tells the client
everything its route and menu gates need. The gates read synchronously at
module-evaluation time, so they need this resolved *before the first render* —
one call at login, not a lookup per gate.

---

## 1. Why authorization moved out of the token

Roles used to be stamped into the JWT as claim keys by the auth server. That
works when one identity store owns one application. It does not survive your app
becoming a SaaS sub-application, where **each organization must grant its own
people access to its own modules without an operator editing anything in the
auth server**.

So the token keeps answering *who is this person*, and your service answers
*what may they do here*. That is the whole reason this endpoint exists.

---

## 2. The data model

Five tables. HR's live in `SibaGlobalContext/AccessManagement/` with an EF
migration (`…_AddedAccessManagementRbac`) you can read as a starting point.

| Table | Holds | Key columns |
|---|---|---|
| `AccessDomain` | one row per protected area | `DomainKey` (`HR.Settings.Employee`), `IsActive` |
| `Permission` | the actions | `PermissionKey` (`CREATE`/`READ`/`UPDATE`/`DELETE`), `IsActive` |
| `Role` | named bundles of grants | `Name`, `IsOrganization`, `IsSystemRole` |
| `RolePermission` | one grant | `RoleId` + `AccessDomainId` + `PermissionId` |
| `UserRole` | one assignment | `UserId` + `RoleId` (unique index), `UserEmail`, `UserName` |

Both `AccessDomain` and `Permission` keep the **matched string separate from the
display name** (`DomainKey`/`Name`, `PermissionKey`/`Name`), so relabelling
"Read" to "Read records" in the admin screen doesn't silently revoke every grant
that depended on the old string. Keep that split.

`Permission` is a table rather than an enum on purpose: the RBAC screens list
permissions from the database, so adding `APPROVE` or `EXPORT` later is a seed
row, not a package release plus a migration in every tenant.

### `UserRole.UserId` is a foreign identity

It is the **auth-service user id** — the JWT `sid` claim, the same value the
portal puts in `siba_ctx.userId`. It is the only identifier shared across the
portal, the auth service and your app, which is what makes it the join key.

There is no foreign key and there cannot be one: your service neither issues nor
owns that id. A user deleted in the auth server leaves an orphan row that grants
nothing (no token will ever present that id again) — harmless. Resolving display
names means asking the auth server, not joining.

Store `UserEmail`/`UserName` at assignment time so the RBAC screens and the audit
trail can name someone without a round trip, and so a grant stays legible after
that user is gone. **Display only — never match on them**: an email can be
reassigned to a different person, an id cannot.

Put a **unique index on (UserId, RoleId)**. Duplicates arrive by ordinary means,
not by misuse: assignment screens re-submit and provisioning replays on bus
redelivery. Enforce it in the database, not just the API.

### ⚠ The tenancy model this assumes

HR is **database-per-organization** (`AddSibaTenantDb`), which is why `Role` has
no `OrganizationId` column and why the bootstrap gate can be a bare
`!await _db.Set<UserRole>().AnyAsync()` — in a per-org database that query
genuinely means "nobody in this organization holds anything".

**If your app is multi-tenant within one shared database, that query is wrong**
and will silently break the bootstrap: it returns `false` as soon as *any*
organization has an assignment, so the second organization onboarded gets no
seed and its owner faces an empty app with no way out. Add your tenant
discriminator to both that check and every query in §3, or adopt the per-org
database model. Decide this before you write the controller.

### Domain keys come from one constant class, by reflection

HR declares every protected area as a `const string` on a `DomainMatrix` class
(`HR`, `HR.Settings`, `HR.Settings.Employee`, …) — the same constants the
controllers use in their `[Authorize]` attributes — and the seed reads them back
by reflection rather than retyping the list:

```csharp
public static IEnumerable<string> DomainKeys() =>
    typeof(DomainMatrix)
        .GetFields(BindingFlags.Public | BindingFlags.Static | BindingFlags.FlattenHierarchy)
        .Where(f => f.IsLiteral && !f.IsInitOnly && f.FieldType == typeof(string))
        .Select(f => (string)f.GetRawConstantValue()!)
        .Where(v => !string.IsNullOrWhiteSpace(v))
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .OrderBy(v => v, StringComparer.OrdinalIgnoreCase);
```

Copy the list by hand instead and you get two places to update with no way to
tell they have drifted — and a domain missing from the seed is not an error, it
is an endpoint **no role can ever be granted**, which surfaces much later as an
unexplained 403.

> **Schema trap:** HR's `Code` column is `varchar(15)` and uniquely indexed,
> while domain keys run to 38 characters. The key cannot go in it, and
> truncating is worse than overflowing — `Finance`, `FinancialInstitution` and
> `FinancialInstitutionType` all collapse to the same `HR.Settings.Fi` and the
> unique index rejects the whole batch. HR generates an ordinal (`DOM001`)
> instead; nothing joins on `Code`, and `DomainKey` is the string authorization
> actually matches on.

---

## 3. `GET api/MyAccess`

```csharp
[Route("api/[controller]")]
[ApiController]
[Authorize]                     // authentication only — NOT a domain policy
public class MyAccessController : ControllerBase
```

**Give it its own controller.** Do not add it as an action on your roles-admin
controller: that one carries a class-level `[Authorize(DomainMatrix.HrSettings)]`,
class-level authorization applies to every action on it, and a self-lookup living
there would be readable only by people who already hold administrative rights.
Every ordinary employee would then be unable to load their own menu. A separate
controller is what lets this require authentication and nothing more.

**The caller must not be able to name the user.** Take the id from the bearer
token, never from a route or query parameter. Accepting one would let any
authenticated user read anyone else's access by changing a value in the URL —
and, once the client trusts the response, act on it.

```csharp
[HttpGet]
public async Task<ResponseJson<MyAccessReadDto>> GetMyAccessAsync()
{
    var rawUserId = this.GetUserGuid();          // from the token
    if (!Guid.TryParse(rawUserId, out var userId))
        throw new BackendException("The signed-in user could not be identified from the access token.");

    var roleIds = await _db.Set<UserRole>()
        .Where(ur => ur.UserId == userId).Select(ur => ur.RoleId).Distinct().ToListAsync();

    var roles = await _db.Set<Role>()
        .Where(r => roleIds.Contains(r.Id)).Select(r => r.Name).ToListAsync();

    // Flattened to "{DomainKey}:{PermissionKey}" so the client answers a permission
    // question with a set lookup instead of walking a nested structure per gate.
    var permissions = await _db.Set<RolePermission>()
        .Where(g => roleIds.Contains(g.RoleId))
        .Select(g => g.AccessDomain.DomainKey + ":" + g.Permission.PermissionKey)
        .Distinct().ToListAsync();

    // TENANT-WIDE, not filtered to this user — see below.
    var organizationHasNoRoleAssignments = !await _db.Set<UserRole>().AnyAsync();

    return new ResponseJson<MyAccessReadDto> { State = true, Message = "Success",
        Data = new MyAccessReadDto { UserId = userId, Roles = roles,
            Permissions = permissions,
            OrganizationHasNoRoleAssignments = organizationHasNoRoleAssignments } };
}
```

**A token with no usable user id is a broken session, not a user with no access.**
Throw. Answering "you have no roles" is indistinguishable to the client from a
correctly-answered empty grant, and it walls every module while looking like a
subscription problem.

Tenant scoping is whatever your service already does with the `X-OTAG` header —
this controller needs no special handling, it just uses the tenant-resolved
`DbContext` like every other controller.

### The response DTO

```csharp
public class MyAccessReadDto
{
    public Guid UserId { get; set; }                        // echoed, so the client can confirm whose access this is
    public List<string> Roles { get; set; } = new();        // NAMES — what the menu filter compares against
    public List<string> Permissions { get; set; } = new();  // "{DomainKey}:{PermissionKey}"
    public bool OrganizationHasNoRoleAssignments { get; set; }
}
```

`OrganizationHasNoRoleAssignments` is **tenant-wide, and that distinction carries
the whole meaning of the flag**. One user with no roles is ordinary — an employee
nobody has granted anything yet. *Zero assignments across the entire tenant*
means provisioning never seeded an owner, and without a bootstrap path that
organization can never grant anyone anything, because the RBAC screens that would
fix it are themselves behind a role.

Phrase it as "any assignment" rather than "any administrator" so the service
needs no shared constant for the seeded role's name.

---

## 4. `POST api/MyAccess/bootstrap` — the first-admin claim

A freshly provisioned organization has no roles, and the screens for creating
roles are behind a role. Left alone, the owner signs in to an empty module rail
with no route to fixing it — a state only an operator with database access could
undo. So the first sign-in seeds itself.

```csharp
[HttpPost("bootstrap")]
public async Task<ResponseJson<MyAccessReadDto>> BootstrapAsync(BootstrapAccessWriteDto request)
```

Four rules, all load-bearing:

1. **Identity comes from the token.** The body carries display details only
   (`UserEmail`, `UserName`). This endpoint grants full access — a caller able to
   name the recipient could grant it to someone else.
2. **One-time gate, checked tenant-wide.** `if (await _db.Set<UserRole>().AnyAsync()) throw` —
   refuse the moment a single assignment exists anywhere in the tenant. That is
   what makes it safe to expose to any authenticated user: it can run exactly
   once per organization and cannot be used to escalate afterwards.
3. **Record the claimant on every row it creates** (`CreatedBy`, and
   `UserEmail`/`UserName` on the assignments). In practice the owner is first
   through the door — they buy the app and launch it before inviting anybody —
   but if an invited employee somehow signed in first they would take the
   administrator role, and you need to be able to see that happened.
4. **A refusal is normal, not an error.** Two tabs signing in at once means the
   second loses the race; the client falls back to a plain read.

What it seeds:

- the four **permissions** (`CREATE`/`READ`/`UPDATE`/`DELETE`);
- every **domain** from the constants class;
- the **role names** the UI gates test for (below);
- **full grants for the grant-all role only** — every domain × every permission;
- **every role assigned to the claimant**.

Then return the seeded access in the same DTO, with the flag now `false`.

### Only the grant-all role gets permissions

The other roles are deliberately left ungranted. What `Payroll.User` may actually
do is *this customer's* policy decision, made on their RolePermissions screen —
not something to guess at seed time. Their **names** already drive the UI gates,
which is what makes the application usable on day one.

### Role names are an exact-match contract with the UI

```csharp
public static readonly string[] RoleNames =
{
    "Global", "Global.CompanySetup", "Global.CompanyInformation", "Global.BranchOffice",
    "Auth", "Auth.Admin", "Auth.Config", "Auth.Config.Domain", "Auth.Config.Roles",
    "Auth.Config.UserManagement",
    "HR.Admin", "HR.User", "Payroll.Admin", "Payroll.User",
    "Performance.Admin", "Performance.User", "LMS.Admin", "LMS.User",
    "ESS.Admin", "ESS.User"
};
```

These are not decorative. The client's route index does an **exact string
match** (`userRoles.includes("HR.Admin")`), so a role named anything else grants
nothing no matter how many permissions hang off it.

`"Global"` is load-bearing twice: the route index checks it, *and* the module
rail's role-set builder treats `GLOBAL` as "sees everything". Drop it and the
owner can reach every route by URL but faces an empty module rail.

> **The dotted-name trap — read before you name a module-gating role.** The
> module rail's `buildUserRoleSet` grants only the **last segment** of a dotted
> role name. So a role named `HR.Payroll` grants `PAYROLL` and specifically
> **not** `HR` — and the HR module then hides itself from the person you just
> gave HR access to.
>
> **Any role that gates a module in the rail must be a bare token** — `HR`,
> `Payroll`, `Performance`. Dotted names are fine for roles that gate nothing in
> the rail (`Auth.Config.Domain`, `Global.BranchOffice`), and they are what the
> route index matches exactly. Know which of the two jobs each name is doing.

**Derive your app's list from your own route tree**, and keep the two in sync —
the client-side matching rules (grant-all names, `module.*` wildcards, last-segment
matching) are in [`gating.md`](gating.md) §6. Mark the seeded roles
`IsSystemRole` so your roles controller refuses to delete them: a deleted
`Global` cannot be recreated from inside an application it just locked the owner
out of.

---

## 5. What the client does with it

For reference — `templates/roles.util.ts`, already written:

- calls `GET api/MyAccess` with `Authorization: Bearer` and `X-OTAG`;
- if `organizationHasNoRoleAssignments` is true, immediately `POST .../bootstrap`
  and use the seeded result;
- caches `{roles, permissions}` in session storage, 5-minute TTL;
- reads **synchronously** from that cache in every gate, and **fails closed** —
  an unknown role set grants nothing.

That last point is the inverse of entitlements, which fail open. See
[`gating.md`](gating.md) §2 for why, and don't reconcile them.

---

## Checklist

- [ ] Five tables exist, `UserRole.UserId` = auth `sid`, unique index on (UserId, RoleId).
- [ ] Tenancy model confirmed — if NOT database-per-organization, every query in
      §3 and the bootstrap gate carry your tenant discriminator.
- [ ] Every protected area is a `const string` on one constants class, used by
      both `[Authorize]` and the seed's reflection.
- [ ] `MyAccessController` is its **own** controller with plain `[Authorize]`.
- [ ] User id read from the token only; no route/query parameter accepts one.
- [ ] Unparseable token id throws rather than returning an empty grant.
- [ ] `OrganizationHasNoRoleAssignments` is computed **tenant-wide**.
- [ ] Permissions returned flattened as `"{DomainKey}:{PermissionKey}"`.
- [ ] `bootstrap` refuses when any assignment exists, takes identity from the
      token, stamps the claimant, and seeds grants for the grant-all role only.
- [ ] Seeded role names match what your route index and menu test for, exactly,
      including a grant-all `Global` — and every role that gates a module in the
      rail is a **bare token**, not a dotted name.
- [ ] Seeded roles are `IsSystemRole` and undeletable.
- [ ] Admin screens exist for Domains, Roles, Permissions and role-permission
      assignment (HR's are at `/system/admin/access/management/*`).
