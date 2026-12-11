/**
 * What the app-bar search can find, and how a query is matched against it.
 *
 * Kept apart from the palette component so the ranking is testable on its own
 * and so the AI assistant can reuse the same index when it needs to answer
 * "where do I do X" with a real link rather than a description of one.
 *
 * The rows here are PAGES. Applications are folded in at search time from the
 * store (see `appEntries`) because they differ per tenant and change without a
 * deploy.
 */

export type SearchGroup = "Pages" | "Applications" | "Admin"

export type SearchEntry = {
  id: string
  title: string
  /** The line under the title. Says what the page is for, not what it is called. */
  hint: string
  url: string
  /** Identifier for `utils/icons` — the palette renders the same glyphs as the rail. */
  icon: string
  group: SearchGroup
  /**
   * Words that should find this row but don't appear in its title.
   *
   * This is the whole reason the search feels "live" rather than literal: people
   * type the word for the JOB ("refund", "vat", "seat", "who has access") and
   * not the word we happened to print in the rail. Add synonyms freely — a
   * wrong-but-plausible term landing on the right page costs nothing; a correct
   * term finding nothing is the failure people remember.
   */
  keywords: string[]
}

/**
 * Pages, in the order they should break ties.
 *
 * `/apps/register-organization` and the legal pages are included even though the
 * rail deliberately hides them: not being in the nav is exactly why someone
 * would search for them.
 */
export const PAGE_ENTRIES: SearchEntry[] = [
  {
    id: "page:apps",
    title: "My Apps",
    hint: "Applications your organization can open",
    url: "/apps",
    icon: "dashboard",
    group: "Pages",
    keywords: ["home", "dashboard", "launch", "open app", "my applications", "workspace"],
  },
  {
    id: "page:store",
    title: "App Store",
    hint: "Browse and subscribe to applications",
    url: "/apps/store",
    icon: "folder",
    group: "Pages",
    keywords: ["browse", "catalogue", "catalog", "marketplace", "add app", "new app", "buy"],
  },
  {
    id: "page:health",
    title: "Service health",
    hint: "Whether the platform and your applications are up",
    url: "/apps/health",
    icon: "activity",
    group: "Pages",
    keywords: ["status", "uptime", "down", "outage", "incident", "not working", "broken", "slow"],
  },
  {
    id: "page:subscriptions",
    title: "Subscriptions",
    hint: "Plans, renewal dates and seat counts",
    url: "/apps/subscriptions",
    icon: "list-details",
    group: "Pages",
    keywords: ["plan", "renew", "renewal", "cancel", "upgrade", "downgrade", "seats", "licence", "license", "entitlement"],
  },
  {
    id: "page:invoices",
    title: "Billing",
    hint: "Invoices, payments and receipts",
    url: "/apps/invoices",
    icon: "report",
    group: "Pages",
    keywords: ["invoice", "invoices", "payment", "pay", "receipt", "vat", "tax", "refund", "card", "charge", "bill"],
  },
  {
    id: "page:members",
    title: "Members",
    hint: "Who is in your organization, and invitations",
    url: "/apps/members",
    icon: "users",
    group: "Pages",
    keywords: ["users", "people", "staff", "team", "invite", "invitation", "role", "permission", "access", "remove user"],
  },
  {
    id: "page:organization",
    title: "Organization",
    hint: "Company details, owners and administrators",
    url: "/apps/organization",
    icon: "building",
    group: "Pages",
    keywords: ["company", "tenant", "owner", "admin", "details", "address", "profile", "rename"],
  },
  {
    id: "page:account",
    title: "Account",
    hint: "Your name, picture, password and passkeys",
    url: "/apps/account",
    icon: "user-circle",
    group: "Pages",
    keywords: ["profile", "me", "password", "passkey", "mfa", "2fa", "two factor", "security", "avatar", "photo", "email"],
  },
  {
    id: "page:settings",
    title: "Settings",
    hint: "Notifications, defaults and permissions",
    url: "/apps/settings",
    icon: "settings",
    group: "Pages",
    keywords: ["preferences", "notification", "theme", "dark mode", "configure", "options"],
  },
  {
    id: "page:register-organization",
    title: "Register organization",
    hint: "Turn your personal workspace into a company",
    url: "/apps/register-organization",
    icon: "building",
    group: "Pages",
    keywords: ["create company", "new organization", "upgrade to company", "business", "register"],
  },
  {
    id: "page:request",
    title: "Request an app",
    hint: "Ask for an application that isn't in the store",
    url: "/apps/request",
    icon: "help",
    group: "Pages",
    keywords: ["ask", "suggest", "custom", "bespoke", "enquiry", "contact"],
  },
  {
    id: "page:help",
    title: "Help Center",
    hint: "Guides and frequently asked questions",
    url: "/apps/help-center",
    icon: "help",
    group: "Pages",
    keywords: ["faq", "support", "how do i", "guide", "docs", "documentation", "question"],
  },
  {
    id: "page:privacy",
    title: "Privacy Policy",
    hint: "How Siba handles your data",
    url: "/apps/privacy-policy",
    icon: "shield-lock",
    group: "Pages",
    keywords: ["gdpr", "data protection", "personal data", "legal", "policy"],
  },
  {
    id: "page:terms",
    title: "Terms of Service",
    hint: "The agreement covering your use of the platform",
    url: "/apps/terms-of-service",
    icon: "file-description",
    group: "Pages",
    keywords: ["terms", "conditions", "agreement", "legal", "contract"],
  },
]

/** Pages only a platform administrator can open — filtered out for everyone else. */
export const ADMIN_ENTRIES: SearchEntry[] = [
  {
    id: "page:admin",
    title: "Platform admin",
    hint: "Operator tools for the whole platform",
    url: "/apps/admin",
    icon: "shield-user",
    group: "Admin",
    keywords: ["operator", "console", "system admin", "superuser", "platform"],
  },
  {
    id: "page:admin-provisioning",
    title: "Tenant provisioning",
    hint: "Requests that failed or went quiet",
    url: "/apps/admin/provisioning",
    icon: "database",
    group: "Admin",
    keywords: ["provisioning", "stuck", "failed", "redrive", "re-drive", "queue", "scaffold", "tenant"],
  },
  {
    id: "page:admin-ai",
    title: "AI assistant",
    hint: "The model behind the in-app assistant, and its key",
    url: "/apps/admin/ai",
    icon: "settings",
    group: "Admin",
    keywords: ["ai", "assistant", "gemini", "openai", "claude", "model", "api key", "chatbot", "bot", "llm"],
  },
]

/**
 * Store applications as search rows.
 *
 * Linked to the store with `?app=` rather than to the app itself: from a search
 * box you are far more often looking for what an application IS than trying to
 * launch it, and the store card carries both — the description and the button.
 */
export function appEntries(
  apps: { id: string; title: string; description?: string | null }[],
): SearchEntry[] {
  return apps.map((app) => ({
    id: `app:${app.id}`,
    title: app.title,
    hint: app.description?.trim() || "Application",
    url: `/apps/store?app=${encodeURIComponent(app.id)}`,
    icon: "folder",
    group: "Applications" as const,
    keywords: ["app", "application", "software"],
  }))
}

/* ── Matching ──────────────────────────────────────────────────────────── */

const GROUP_ORDER: Record<SearchGroup, number> = { Pages: 0, Applications: 1, Admin: 2 }

/**
 * How well one term matches one row — lower is better, null is "not at all".
 *
 * The ranks are deliberately coarse. Fine-grained scoring (edit distance, term
 * frequency) produces orders nobody can predict; four buckets means a title
 * match always outranks a synonym match, which is the only rule a user needs to
 * hold in their head for the list to stop feeling random.
 */
function termRank(entry: SearchEntry, term: string): number | null {
  const title = entry.title.toLowerCase()
  if (title.startsWith(term)) return 0
  if (title.includes(term)) return 1
  if (entry.keywords.some((k) => k.includes(term))) return 2
  if (entry.hint.toLowerCase().includes(term)) return 3
  return null
}

/**
 * Rank rows against a query. Every term must match SOMETHING on the row, so
 * "invoice vat" narrows rather than widens — the behaviour people expect from a
 * search box, and the opposite of what an OR would give them.
 */
export function searchEntries(entries: SearchEntry[], query: string): SearchEntry[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return []

  const scored: { entry: SearchEntry; score: number }[] = []
  for (const entry of entries) {
    let score = 0
    let matched = true
    for (const term of terms) {
      const rank = termRank(entry, term)
      if (rank === null) {
        matched = false
        break
      }
      score += rank
    }
    if (matched) scored.push({ entry, score })
  }

  return scored
    .sort(
      (a, b) =>
        a.score - b.score ||
        GROUP_ORDER[a.entry.group] - GROUP_ORDER[b.entry.group] ||
        a.entry.title.localeCompare(b.entry.title),
    )
    .map((s) => s.entry)
}

/** What the palette shows before anything is typed. */
export function defaultEntries(isAdmin: boolean): SearchEntry[] {
  const suggested = ["page:apps", "page:store", "page:invoices", "page:members", "page:health"]
  const pages = suggested
    .map((id) => PAGE_ENTRIES.find((e) => e.id === id))
    .filter((e): e is SearchEntry => Boolean(e))
  return isAdmin ? [...ADMIN_ENTRIES.slice(0, 1), ...pages] : pages
}
