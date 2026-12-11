import "server-only"

import { SUBSCRIPTION_SERVICE_URL } from "@/lib/bff/config"
import { ROUTES } from "@/services/service"

/**
 * Landing page content, fetched from the subscription service.
 *
 * These are the only backend calls in the app that carry no credential: the
 * marketing site has no session, so they go straight to the service rather than
 * through /api/proxy (which attaches a bearer token). The matching endpoints are
 * explicitly [AllowAnonymous] — everything else on that service is behind the
 * fallback authorization policy.
 *
 * Every fetcher returns `null` rather than throwing, matching the convention in
 * lib/apps.ts. The landing page treats that as "use the bundled copy", so a
 * backend outage degrades the page to static content instead of a 500.
 */

const REVALIDATE_SECONDS = 300

export type LandingFaq = {
  /** The question's slug. Doubles as the accordion anchor and the vote address. */
  id: string
  question: string
  answer: string
  /** Optional trailing link — rendered only when both label and href are present. */
  linkLabel?: string | null
  linkUrl?: string | null
  category?: string | null
  helpfulCount: number
  notHelpfulCount: number
  /** How this visitor already voted, when the request carried a voter key. */
  myRating?: FaqRating | null
}

/** The two verdicts a visitor can leave. Mirrors the backend's string labels. */
export type FaqRating = "helpful" | "not_helpful"

/** One page of the /faq browser, plus what its chrome needs. */
export type LandingFaqPage = {
  items: LandingFaq[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  categories: string[]
}

const asRating = (v: unknown): FaqRating | null =>
  v === "helpful" || v === "not_helpful" ? v : null

/** Shared shape mapper — the list and paged endpoints project the same DTO. */
function toLandingFaq(d: Record<string, unknown>): LandingFaq {
  return {
    id: String(d.slug),
    question: String(d.question ?? ""),
    answer: String(d.answer ?? ""),
    linkLabel: (d.linkLabel as string | null) ?? null,
    linkUrl: (d.linkUrl as string | null) ?? null,
    category: (d.category as string | null) ?? null,
    helpfulCount: Number(d.helpfulCount ?? 0),
    notHelpfulCount: Number(d.notHelpfulCount ?? 0),
    myRating: asRating(d.myRating),
  }
}

export type LandingAppModule = {
  name: string
  description?: string | null
}

export type LandingApp = {
  id: string
  title: string
  /** Card blurb. */
  tagline?: string | null
  /** Longer copy for the info dialog. */
  summary?: string | null
  /** Card artwork, already rewritten to a same-origin path. */
  cardImageUrl?: string | null
  /** Lucide icon name — resolved by components/landing/landing-icons.ts. */
  iconKey?: string | null
  accentFrom?: string | null
  accentVia?: string | null
  accentTo?: string | null
  modules: LandingAppModule[]
}

/**
 * Rewrite a backend media path to this app's own origin.
 *
 * Uploads are served by the subscription service at /uploads/<file>, but that
 * host is server-only — the browser doesn't know it and shouldn't. Routing the
 * request through /api/media keeps images same-origin, which means next/image
 * works without remotePatterns config and there is no CORS involved.
 *
 * Built with ROUTES.media so the basePath is included. A bare "/api/media/…"
 * escapes the /sibaapps sub-application and 404s against the parent site —
 * Next prefixes <Link> and asset URLs, never a path you assemble yourself.
 */
function toMediaUrl(path: unknown): string | null {
  if (typeof path !== "string" || path.length === 0) return null
  // Absolute URLs (an external CDN, say) and data URLs are already loadable.
  if (/^(https?:|data:)/i.test(path)) return path
  return ROUTES.media(path.replace(/^\/?(uploads\/)?/, ""))
}

/**
 * The published FAQ list.
 *
 * With no options this is the original call — every live question in display order.
 * The landing page asks for `{ sort: "helpful", top: 6 }` to get the shortlist of
 * best-rated answers instead.
 *
 * `voterKey` is passed through when the visitor has one, so each question comes back
 * carrying their own verdict and the buttons render already locked. Requests that
 * carry a key are NOT cached — the response is per-visitor, and serving one person's
 * votes to everyone else would be worse than the extra round trip.
 */
export async function fetchLandingFaqs(options?: {
  sort?: "helpful" | "order"
  top?: number
  voterKey?: string | null
}): Promise<LandingFaq[] | null> {
  try {
    const params = new URLSearchParams()
    if (options?.sort) params.set("sort", options.sort)
    if (options?.top) params.set("top", String(options.top))
    if (options?.voterKey) params.set("voterKey", options.voterKey)

    const query = params.toString()
    const res = await fetch(
      `${SUBSCRIPTION_SERVICE_URL}api/faq/public${query ? `?${query}` : ""}`,
      {
        headers: { "Content-Type": "application/json" },
        ...(options?.voterKey
          ? { cache: "no-store" as const }
          : { next: { revalidate: REVALIDATE_SECONDS } }),
      },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return null

    return json.data
      // The accordion keys off the slug; an entry without one can't be rendered.
      .filter((d: Record<string, unknown>) => typeof d?.slug === "string" && d.slug)
      .map(toLandingFaq)
  } catch {
    return null
  }
}

/**
 * One page of the /faq browser: keyword search, optional category, pagination.
 *
 * Always uncached — the result depends on what the visitor typed, and on their own
 * votes when a key is present.
 */
export async function fetchFaqPage(options: {
  search?: string
  category?: string
  sort?: "helpful" | "order"
  page?: number
  pageSize?: number
  voterKey?: string | null
}): Promise<LandingFaqPage | null> {
  try {
    const params = new URLSearchParams()
    if (options.search) params.set("search", options.search)
    if (options.category) params.set("category", options.category)
    if (options.sort) params.set("sort", options.sort)
    params.set("page", String(options.page ?? 1))
    params.set("pageSize", String(options.pageSize ?? 10))
    if (options.voterKey) params.set("voterKey", options.voterKey)

    const res = await fetch(`${SUBSCRIPTION_SERVICE_URL}api/faq/public/search?${params}`, {
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !json.data) return null

    const d = json.data as Record<string, unknown>
    const items = Array.isArray(d.items) ? d.items : []

    return {
      items: (items as Record<string, unknown>[])
        .filter((x) => typeof x?.slug === "string" && x.slug)
        .map(toLandingFaq),
      totalCount: Number(d.totalCount ?? 0),
      page: Number(d.page ?? 1),
      pageSize: Number(d.pageSize ?? 10),
      totalPages: Number(d.totalPages ?? 0),
      categories: Array.isArray(d.categories) ? (d.categories as string[]) : [],
    }
  } catch {
    return null
  }
}

/**
 * Send a vote to the subscription service. Returns the refreshed tallies, or null
 * when the call failed — the caller decides what to tell the visitor.
 */
export async function submitFaqVote(input: {
  slug: string
  isHelpful: boolean
  voterKey: string
  userId?: string | null
  clientIp?: string | null
}): Promise<{ result: FaqVoteResult | null; message: string; ok: boolean }> {
  try {
    const res = await fetch(`${SUBSCRIPTION_SERVICE_URL}api/faq/public/vote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Pass the visitor's address through so the backend's per-IP vote throttle
        // sees the real voter rather than this server.
        ...(input.clientIp ? { "X-Forwarded-For": input.clientIp } : {}),
      },
      body: JSON.stringify({
        slug: input.slug,
        isHelpful: input.isHelpful,
        voterKey: input.voterKey,
        userId: input.userId ?? null,
      }),
      cache: "no-store",
    })

    const json = await res.json().catch(() => null)
    const message = typeof json?.message === "string" ? json.message : ""

    if (!res.ok || !json?.state || !json.data)
      return { result: null, ok: false, message: message || "We couldn't record your feedback." }

    const d = json.data as Record<string, unknown>
    return {
      ok: true,
      message,
      result: {
        slug: String(d.slug ?? input.slug),
        helpfulCount: Number(d.helpfulCount ?? 0),
        notHelpfulCount: Number(d.notHelpfulCount ?? 0),
        myRating: asRating(d.myRating),
        alreadyVoted: Boolean(d.alreadyVoted),
      },
    }
  } catch {
    return { result: null, ok: false, message: "We couldn't reach our servers. Please try again." }
  }
}

export type FaqVoteResult = {
  slug: string
  helpfulCount: number
  notHelpfulCount: number
  myRating: FaqRating | null
  alreadyVoted: boolean
}

/** The curated product cards for the ecosystem carousel, in display order. */
export async function fetchLandingApps(): Promise<LandingApp[] | null> {
  try {
    const res = await fetch(`${SUBSCRIPTION_SERVICE_URL}api/application/landing`, {
      headers: { "Content-Type": "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return null

    return json.data.map((d: Record<string, unknown>) => ({
      id: String(d.id ?? d.slug ?? d.title ?? ""),
      title: String(d.title ?? "Untitled"),
      tagline: (d.tagline as string | null) ?? null,
      summary: (d.summary as string | null) ?? null,
      cardImageUrl: toMediaUrl(d.cardImageUrl),
      iconKey: (d.iconKey as string | null) ?? null,
      accentFrom: (d.accentFrom as string | null) ?? null,
      accentVia: (d.accentVia as string | null) ?? null,
      accentTo: (d.accentTo as string | null) ?? null,
      modules: Array.isArray(d.modules)
        ? (d.modules as Record<string, unknown>[]).map((m) => ({
            name: String(m?.name ?? ""),
            description: (m?.description as string | null) ?? null,
          }))
        : [],
    }))
  } catch {
    return null
  }
}
