import "server-only"

/**
 * What the assistant is allowed to know about SibaApps.
 *
 * ── The boundary, and why it is drawn here ──────────────────────────────────
 * Everything below is what a customer could learn by using the portal with a
 * patient support agent beside them. That is the whole test. Deliberately NOT
 * here, and not to be added later "for better answers":
 *
 *   · service hostnames, ports, or which IIS application is which
 *   · the cookie names, token claims, or how the launch handoff works
 *   · the provisioning message bus, exchange type, or routing keys
 *   · anything an operator sees on /apps/admin, including failure reasons
 *   · any key, connection string, or internal path
 *
 * The reason is not that the model would leak it on purpose. It is that every
 * word here is reachable by anyone who can type into the chat box, including
 * someone trying to map the system from the outside. A help corpus is a
 * published document — write it as one.
 *
 * ── Why TypeScript and not .md files on disk ────────────────────────────────
 * A markdown folder read with fs at request time is not traced by the Next
 * build, so it works locally and 404s in the deployed bundle. Articles as
 * modules ship with the app, typecheck, and diff in review like any other code.
 */

export type Article = {
  id: string
  title: string
  /** The page this is about, when there is one. The assistant cites it. */
  url?: string
  /** Retrieval terms — the words a user would type, not the words we print. */
  tags: string[]
  body: string
}

export const KNOWLEDGE: Article[] = [
  {
    id: "orientation",
    title: "What SibaApps is",
    url: "/apps",
    tags: ["what is", "overview", "portal", "start", "siba", "sibaapps", "getting started"],
    body: `SibaApps is the portal an organization uses to get at the Siba business applications it subscribes to — HR, payroll, business intelligence and others.

The portal itself is not where the work happens. It is where you subscribe to an application, pay for it, decide who in your organization may use it, and then open it. The work happens inside each application.

The main areas are:
- My Apps — the applications your organization can open right now.
- App Store — everything available on the platform, whether or not you have it.
- Service health — whether the platform and your applications are up.
- Subscriptions — the plans you hold, and when they renew.
- Billing — invoices and payments.
- Members — who is in your organization.
- Organization — your company's own details.`,
  },
  {
    id: "workspaces",
    title: "Personal workspaces and company organizations",
    url: "/apps/register-organization",
    tags: [
      "personal", "company", "organization", "workspace", "individual", "business",
      "register organization", "upgrade", "create company", "tenant",
    ],
    body: `Every account starts with a personal workspace — a workspace of one, so you can subscribe to an application and use it on your own without setting up a company first.

A company organization is the other kind. It can hold many members, it has its own billing, and its subscriptions belong to the company rather than to any one person.

You can turn a personal workspace into a company from Register organization. This is an upgrade in place: the subscriptions and data already there come with you, so nothing has to be bought again.

If you belong to more than one organization, you choose which one you are working in when you sign in, and you can switch afterwards from the organization menu.`,
  },
  {
    id: "apps-launch",
    title: "Opening an application",
    url: "/apps",
    tags: ["open", "launch", "start app", "my apps", "sign in again", "second login", "access app"],
    body: `My Apps lists the applications your organization has and you are allowed to open. Click a card to go into the application.

You should not be asked to sign in a second time, and you should not be asked to pick your organization again — the portal passes both to the application.

A card can be locked for a few reasons:
- The application is still being set up. New subscriptions take a few minutes to build a dedicated workspace for your organization; the card unlocks itself when it is ready, and you get an email. It is safe to close the page while you wait.
- Your organization has the application, but your account has not been given access to it. A member with the owner or administrator role can grant that from Members.
- The subscription has lapsed. Check Subscriptions.

If a card has been "setting up" for much longer than that, say so in a support request — it usually means the setup request needs a nudge from the Siba team rather than anything you can fix.`,
  },
  {
    id: "store-subscribe",
    title: "Finding and subscribing to an application",
    url: "/apps/store",
    tags: [
      "subscribe", "buy", "add app", "new application", "store", "plan", "trial",
      "how much", "price", "cost", "purchase",
    ],
    body: `The App Store lists every application on the platform. Open a card to read what the application does and what plans it comes on.

Subscribing runs: choose a plan, confirm what it costs, pay, then wait while the application builds a workspace for your organization. The application appears in My Apps when that finishes.

Subscriptions are held by the ORGANIZATION, not by you personally. If you subscribe inside a company organization, the company holds it and you decide separately, from Members, which members may use it.

If the application you need is not in the store, use Request an app — that goes to the Siba team.`,
  },
  {
    id: "subscriptions",
    title: "Plans, renewals and cancelling",
    url: "/apps/subscriptions",
    tags: [
      "subscription", "renew", "renewal", "cancel", "upgrade", "downgrade", "expire",
      "expired", "seats", "licence", "license", "change plan", "lapsed",
    ],
    body: `Subscriptions shows every plan your organization holds, which application it is for, what state it is in, and when it next renews.

- Changing plan — open the subscription and choose another plan. Moving up usually takes effect immediately; moving down usually takes effect at the next renewal, so you keep what you have already paid for.
- Cancelling — the subscription runs to the end of the period you have paid for and then stops. It does not cut off the moment you cancel.
- After it lapses — the application stops opening from My Apps. Your data is not deleted straight away; resubscribing within the retention window brings it back. Ask support if you need to know the exact window for your plan.

Seat counts, where a plan has them, are on the same page. Adding seats mid-period is normally charged pro rata on the next invoice.`,
  },
  {
    id: "billing",
    title: "Invoices, payments and receipts",
    url: "/apps/invoices",
    tags: [
      "invoice", "invoices", "billing", "payment", "pay", "receipt", "vat", "tax",
      "refund", "card", "failed payment", "charge", "bill", "unpaid", "overdue",
    ],
    body: `Billing lists every invoice raised against your organization, paid or not, with the newest first. Open one to see the lines that make it up and to download it.

- Paying — an unpaid invoice has a pay action that takes you to the payment page. When payment clears, the invoice moves to paid and any subscription waiting on it activates.
- A payment that did not go through — the invoice stays unpaid and can simply be paid again. A card is most often declined for an expired date or a bank block on online payments; the portal does not see the reason your bank gave.
- Receipts — the paid invoice is the receipt; download it from the same page.
- Refunds and billing disputes are not self-service. Raise those through support.

Invoices belong to the organization. If you cannot see one you expect, check you are in the right organization.`,
  },
  {
    id: "members",
    title: "Members, invitations and roles",
    url: "/apps/members",
    tags: [
      "member", "members", "invite", "invitation", "user", "staff", "team", "role",
      "permission", "access", "remove user", "owner", "administrator", "add someone",
    ],
    body: `Members is where a company organization manages who belongs to it. Personal workspaces have no members — that is the difference between the two.

- Inviting — send an invitation to an email address. They get a link, and it takes them through creating an account if they do not have one. Until they accept, they show as pending, and you can cancel or resend.
- Roles — a member's role is held per organization, so the same person can be an administrator in one and an ordinary member in another. Owners and administrators can manage members and subscriptions; ordinary members use the applications they have been given.
- Access to applications — belonging to the organization is not the same as being allowed into every application it subscribes to. Grant that per member.
- Removing someone — they lose access to the organization and its applications immediately. Their own account continues to exist.

An organization must keep at least one owner, so the last one cannot be removed or demoted.`,
  },
  {
    id: "organization",
    title: "Organization details",
    url: "/apps/organization",
    tags: ["organization", "company", "details", "address", "rename", "profile", "owner", "tenant"],
    body: `Organization holds your company's own record — its name, its contact and address details, and who owns and administers it. What appears on your invoices comes from here, so correct it here rather than asking for an invoice to be reissued.

Only owners and administrators can change it. Everyone else sees the page read-only.`,
  },
  {
    id: "account-security",
    title: "Your account, password, MFA and passkeys",
    url: "/apps/account",
    tags: [
      "account", "profile", "password", "reset password", "forgot", "mfa", "2fa",
      "two factor", "authenticator", "passkey", "security", "email", "name", "photo",
      "avatar", "locked out", "change email",
    ],
    body: `Account is your own record rather than your organization's: your name, your picture, and how you sign in.

- Password — change it from Account when signed in. If you cannot sign in, use the forgotten-password link on the sign-in page, which emails you a reset link.
- Multi-factor authentication — turn it on from Account. You scan a code into an authenticator app, and from then on signing in asks for a six-digit code as well as your password. Keep the recovery codes you are shown; they are how you get back in if you lose the phone.
- Passkeys — a passkey lets you sign in with your device's own fingerprint, face or PIN instead of typing a password. You can register more than one, which is worth doing so losing a device does not lock you out.

If you are locked out and have neither recovery codes nor a second passkey, an owner or administrator of your organization can help, or contact support.`,
  },
  {
    id: "health",
    title: "When something is not working",
    url: "/apps/health",
    tags: [
      "down", "not working", "broken", "error", "outage", "slow", "status", "health",
      "unavailable", "cannot open", "failed", "problem", "issue",
    ],
    body: `Service health reports whether the platform and each of your applications are answering right now. Check it first — it separates "the platform has a problem" from "something is wrong with my account", and those need completely different next steps.

If health shows everything operational and you still cannot do something:
- Cannot open an application — check Subscriptions is active, and check with an administrator that your account has been granted that application.
- An application never appeared after subscribing — give it a few minutes; if it stays that way, raise it with support, since setting up a new workspace is a background job that occasionally needs a nudge.
- Cannot see invoices or members you expect — check you are in the right organization.
- Signed out unexpectedly — sessions expire; sign in again.

Include what you were doing, what you expected, and what you saw when you contact support.`,
  },
  {
    id: "support",
    title: "Getting help from a person",
    url: "/apps/help-center",
    tags: ["support", "help", "contact", "human", "ticket", "email", "faq", "talk to someone"],
    body: `The Help Center carries guides and frequently asked questions, and it is searchable.

For anything the portal cannot do by itself — refunds, billing disputes, a subscription stuck setting up, an account locked out with no recovery codes — go through support rather than trying to force it from the interface. Request an app is the route for asking for an application that is not in the store.`,
  },
  {
    id: "navigation",
    title: "Finding your way around",
    tags: ["where", "find", "navigate", "search", "menu", "sidebar", "shortcut", "how do i get to"],
    body: `The rail down the left side is the main navigation. The bar across the top has search, notifications, and your account menu.

Search is the fastest route anywhere: press Ctrl+K (Cmd+K on a Mac) or click the search box, type what you are after — the page name or just the word for the job, like "invoice", "invite someone" or "renew" — and press Enter on the result.

Some pages are not permanently listed in the rail because they are reached from elsewhere: Account and Settings from the avatar menu, Register organization from the banner or from Account.`,
  },
]

/* ── Retrieval ─────────────────────────────────────────────────────────────── */

/**
 * Pick the articles worth sending with a question.
 *
 * The corpus is small enough that the whole thing would fit in a prompt, and
 * sending all of it is genuinely tempting. It is still wrong: an assistant given
 * eleven articles answers the question it likes best rather than the one asked,
 * and every request pays for the lot. Narrowing to the few that match keeps the
 * answers pointed and the bill proportional to use.
 *
 * Scored on tag and title hits, with a body fallback so a phrase that appears
 * only in prose still finds its article. `ORIENTATION_ID` always rides along —
 * without it, "what is this?" matches nothing and the assistant has to guess
 * what product it works for.
 */
const ORIENTATION_ID = "orientation"

export function retrieve(query: string, limit = 4): Article[] {
  const terms = query.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2)

  const scored = KNOWLEDGE.map((article) => {
    let score = 0
    const title = article.title.toLowerCase()
    const body = article.body.toLowerCase()
    for (const term of terms) {
      if (article.tags.some((tag) => tag.includes(term))) score += 3
      if (title.includes(term)) score += 2
      if (body.includes(term)) score += 1
    }
    return { article, score }
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.article)

  const orientation = KNOWLEDGE.find((a) => a.id === ORIENTATION_ID)
  const hasOrientation = scored.some((a) => a.id === ORIENTATION_ID)
  return orientation && !hasOrientation ? [...scored, orientation] : scored
}
