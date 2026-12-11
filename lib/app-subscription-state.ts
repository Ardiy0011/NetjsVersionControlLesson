"use client"

/**
 * What an organization's subscription for ONE application is worth right now —
 * and, crucially, whether the money it is waiting on is a FIRST PURCHASE or a
 * RENEWAL.
 *
 * Those two are the same shape (a subscription row, an unpaid invoice, no
 * access) and completely different events, and the UI used to conflate them. A
 * customer whose paid year had lapsed clicked their app in the store, got a
 * modal saying "Your payment hasn't come through / the subscription was created
 * but hasn't been paid for", and reasonably concluded their original purchase
 * had never gone through. Nothing on the screen said "this ran out, renew it".
 *
 * The distinction is carried entirely by subscription STATUS, so it is decided
 * here, once, and every surface (My Apps, the app modal, Billing) reads the same
 * answer:
 *
 *   PendingPayment / PendingVerification → a first purchase awaiting money
 *   PendingRenewal                       → a term that ended, awaiting a renewal
 *   Expired / Suspended                  → a term that ended and lapsed entirely
 *
 * DATES ARE CHECKED TOO. The service flips Active → PendingRenewal from a
 * Hangfire job; until that job runs, a subscription can be Active with an end
 * date in the past. Trusting status alone would show a launch button for a term
 * that has already run out, so a lapsed end date demotes a live subscription to
 * "renewal due" here rather than waiting for the backend to catch up.
 */

import { fetchMyAppCards, fetchStoreCards, type AppCard } from "@/lib/apps"
import { fetchAllPlans, type Plan } from "@/lib/plans"
import { fetchOpenInvoices, type InvoiceLite } from "@/lib/payments"
import { fetchOrgSubscriptions, type OrgSubscription } from "@/lib/subscriptions"

/**
 * The one word that decides what an application's card and modal offer.
 *
 * `pending` and `renewal-due` are deliberately separate members rather than one
 * "unpaid" — telling them apart is the whole point of this module.
 */
export type AppSubscriptionPhase =
  /** Never bought. Offer it. */
  | "none"
  /** A FIRST purchase whose payment hasn't been confirmed. Nothing to renew. */
  | "pending"
  /** Paid, in term, usable today. */
  | "live"
  /**
   * A renewal is owed. This does NOT imply the term is over, and must never be
   * treated as "blocked" on its own — see `usable`.
   */
  | "renewal-due"
  /** The term ended and lapsed — access is withdrawn until it is renewed. */
  | "expired"
  /** Cancelled and run out. Buying again is a fresh subscription. */
  | "cancelled"

export interface AppSubscriptionState {
  appId: string
  phase: AppSubscriptionPhase
  /** The subscription the phase was decided from (the most significant one). */
  subscription: OrgSubscription | null
  plan: Plan | null
  /** End of the current term, when there is one. */
  endDate: Date | null
  /** Whole days until `endDate` — NEGATIVE once it has passed. */
  daysRemaining: number | null
  /**
   * May they open it RIGHT NOW? Deliberately separate from `phase`, which
   * describes the billing situation.
   *
   * Conflating the two is the bug this field exists to prevent. The renewal job
   * raises the renewal invoice and moves a subscription to PendingRenewal a WEEK
   * BEFORE the term ends, so `phase` becomes "renewal-due" while there is still
   * a week of paid access left. Treating that as blocked greyed out — and
   * refused to launch — an application the customer had every right to open, and
   * that the launch endpoint would have opened perfectly happily.
   *
   * Mirrors the service's `OrganizationSubscription.IsActive()`: access runs to
   * the end date plus the plan's grace period. `EntitlementsService` selects on
   * exactly that predicate, so an app opened here also receives its entitlements.
   */
  usable: boolean
  /** End of access, once grace is counted. Null when there is no term. */
  accessEndsAt: Date | null
  /**
   * Has this organization held this application before? True for anything that
   * needs renewing, and also for a re-purchase made after a lapse — so the copy
   * never greets a returning customer as a first-time buyer.
   */
  isRenewal: boolean
  /** An unpaid invoice for this subscription, so a CTA can settle it directly. */
  openInvoice: InvoiceLite | null
}

/**
 * Phases where the application is owned but the billing situation needs
 * attention. NOT the same as "cannot be opened" — read `usable` for that.
 * `renewal-due` appears here because it warrants a warning, and is very often
 * still perfectly launchable.
 */
export const ATTENTION_PHASES: AppSubscriptionPhase[] = ["pending", "renewal-due", "expired"]

/** Phases that a renewal payment (rather than a new purchase) resolves. */
export const RENEWAL_PHASES: AppSubscriptionPhase[] = ["renewal-due", "expired"]

/** Which phase wins when an org holds several subscriptions for one app. */
const RANK: Record<AppSubscriptionPhase, number> = {
  live: 5,
  "renewal-due": 4,
  pending: 3,
  expired: 2,
  cancelled: 1,
  none: 0,
}

const DAY_MS = 86_400_000

function parseDate(iso: string): Date | null {
  const t = Date.parse(iso)
  return Number.isFinite(t) ? new Date(t) : null
}

/** Whole days from now until `date`; negative once it is in the past. */
function daysUntil(date: Date | null): number | null {
  if (!date) return null
  return Math.ceil((date.getTime() - Date.now()) / DAY_MS)
}

/**
 * One subscription's phase, from its status and then its dates.
 *
 * The date check only ever demotes. A backend that says Expired is believed
 * immediately; a backend that still says Active is second-guessed only when the
 * term it names has demonstrably run out.
 */
function phaseOf(sub: OrgSubscription): AppSubscriptionPhase {
  switch (sub.status) {
    case "Active":
    case "Trial": {
      const end = parseDate(sub.endDate)
      // Term over but the service hasn't run its expiry pass yet. "Renewal due"
      // rather than "expired": the plan's grace period may still be running, and
      // the customer's next move is identical either way.
      return end && end.getTime() < Date.now() ? "renewal-due" : "live"
    }
    case "PendingRenewal":
      // A renewal INVOICE exists. That is all this says. The term itself may
      // still have a week to run — the renewal job raises the invoice ahead of
      // time — so this phase drives a warning, never a lockout.
      return "renewal-due"
    case "PendingPayment":
    case "PendingVerification":
      return "pending"
    case "Expired":
    // Suspended is a platform-side withdrawal rather than a lapse, but from the
    // customer's seat it reads the same and settling the account is the same
    // move — so it shares the phase and differs only in the copy above it.
    case "Suspended":
      return "expired"
    case "Cancelled":
      return "cancelled"
    default:
      return "none"
  }
}

/** An empty state for an application the org holds nothing for. */
export function emptyAppSubscriptionState(appId: string): AppSubscriptionState {
  return {
    appId,
    phase: "none",
    subscription: null,
    plan: null,
    endDate: null,
    accessEndsAt: null,
    daysRemaining: null,
    usable: false,
    isRenewal: false,
    openInvoice: null,
  }
}

/** Everything the phase calculation reads, fetched once and shared. */
export interface OrgSubscriptionSnapshot {
  /** appId → state. Only applications the org has some subscription row for. */
  states: Map<string, AppSubscriptionState>
  /** Cards for the org's LIVE applications (what My Apps has always shown). */
  liveCards: AppCard[]
  /**
   * Cards for applications the org owns but cannot currently open — looked up
   * from the store catalogue, because the My Apps endpoint only returns live
   * ones. This is what stops an expired application from vanishing.
   */
  lapsedCards: AppCard[]
  /**
   * The card lookup FAILED, as opposed to answering "you have none". Callers
   * must keep these apart: "we couldn't ask" rendered as "you own nothing"
   * sends someone hunting for a purchase that is sitting there intact.
   */
  loadFailed: boolean
}

/**
 * Read the org's whole subscription picture in one pass.
 *
 * Five requests, four of which the surfaces below already made separately. The
 * store catalogue is the addition, because it is the only place a card for a
 * lapsed application can come from.
 */
export async function fetchOrgSubscriptionSnapshot(
  orgId: string,
  /**
   * Resolve cards for the lapsed applications too. Only My Apps needs them — it
   * is the surface that has to keep showing an expired app. A caller asking
   * about ONE application it already holds a card for skips the whole store
   * catalogue.
   */
  options: { withLapsedCards?: boolean } = { withLapsedCards: true },
): Promise<OrgSubscriptionSnapshot> {
  const [liveCards, storeCards, subs, plans, invoices] = await Promise.all([
    fetchMyAppCards(orgId),
    options.withLapsedCards ? fetchStoreCards() : Promise.resolve<AppCard[]>([]),
    fetchOrgSubscriptions(orgId),
    fetchAllPlans(),
    fetchOpenInvoices(orgId),
  ])

  const plansById = new Map(plans.map((p) => [p.id, p]))
  const liveIds = new Set((liveCards ?? []).map((c) => c.id))

  // One open invoice per subscription — the soonest due, which is the one the
  // customer is actually being chased for.
  const invoicesBySub = new Map<string, InvoiceLite>()
  for (const inv of invoices) {
    if (!inv.organizationSubscriptionId) continue
    const held = invoicesBySub.get(inv.organizationSubscriptionId)
    if (!held || Date.parse(inv.dueDate) < Date.parse(held.dueDate))
      invoicesBySub.set(inv.organizationSubscriptionId, inv)
  }

  const states = new Map<string, AppSubscriptionState>()
  /** Applications this org has ever held a lapsed/ended term for. */
  const everLapsed = new Set<string>()

  for (const sub of subs) {
    const plan = plansById.get(sub.subscriptionPlanId) ?? null
    // Without the plan we cannot say WHICH application this is for, so it can't
    // drive a card. Billing still sees it — that works off invoices.
    if (!plan) continue

    const phase = phaseOf(sub)
    // Keyed on STATUS, not on the phase above: the phase demotes a date-lapsed
    // Active row to "renewal-due" before the backend has agreed, and a term that
    // is merely a day past its date has not "ended before" in any sense the copy
    // below should lean on.
    if (["PendingRenewal", "Expired", "Cancelled"].includes(sub.status))
      everLapsed.add(plan.applicationId)

    const previous = states.get(plan.applicationId)
    if (previous && RANK[previous.phase] >= RANK[phase]) continue

    const endDate = parseDate(sub.endDate)
    // Access runs to the end of the term PLUS the plan's grace period — the same
    // window `OrganizationSubscription.IsActive()` grants.
    const accessEndsAt = endDate
      ? new Date(endDate.getTime() + (plan.gracePeriod || 0) * DAY_MS)
      : null
    states.set(plan.applicationId, {
      appId: plan.applicationId,
      phase,
      subscription: sub,
      plan,
      endDate,
      accessEndsAt,
      daysRemaining: daysUntil(endDate),
      usable:
        phase === "live" ||
        // Renewal owed, term not yet over: still theirs to open. This is the
        // common case for the whole week between the renewal invoice being
        // raised and the term actually ending.
        (phase === "renewal-due" && !!accessEndsAt && accessEndsAt.getTime() >= Date.now()),
      isRenewal: false, // filled in below, once every row has been seen
      openInvoice: invoicesBySub.get(sub.id) ?? null,
    })
  }

  for (const [appId, state] of states) {
    // The service returning a card is proof of access, whatever the dates
    // suggest — that endpoint is what actually grants it. This only ever GRANTS
    // usability; it never revokes it, so a card the service withheld can still
    // be usable on the grace-window reasoning above.
    if (liveIds.has(appId)) state.usable = true
    state.isRenewal = everLapsed.has(appId) || RENEWAL_PHASES.includes(state.phase)
  }

  // Cards for owned-but-UNUSABLE applications — the ones that genuinely cannot
  // be opened and so are not in the live set. A renewal that is merely due does
  // not land here: it stays in the launchable grid wearing a warning.
  const lapsedIds = new Set(
    [...states.values()]
      .filter((s) => !s.usable && ATTENTION_PHASES.includes(s.phase) && !liveIds.has(s.appId))
      .map((s) => s.appId),
  )

  /**
   * Usable, but the cards endpoint did not return it.
   *
   * Only happens against a service that still filters My Apps to Active/Trial
   * and so drops a PendingRenewal subscription the moment its renewal invoice is
   * raised. The card is recovered from the store catalogue rather than left out,
   * because otherwise an application with a week of paid access left appears in
   * neither list and simply disappears. Once the service ships the matching fix
   * this set is empty and the branch costs nothing.
   */
  const recovered = (storeCards ?? []).filter((c) => {
    const s = states.get(c.id)
    return !!s && s.usable && !liveIds.has(c.id)
  })

  return {
    states,
    liveCards: [...(liveCards ?? []), ...recovered],
    lapsedCards: (storeCards ?? []).filter((c) => lapsedIds.has(c.id)),
    loadFailed: liveCards === null,
  }
}

/** One application's state — the app detail modal's question. */
export async function fetchAppSubscriptionState(
  orgId: string,
  appId: string,
): Promise<AppSubscriptionState> {
  const snapshot = await fetchOrgSubscriptionSnapshot(orgId, { withLapsedCards: false })
  return snapshot.states.get(appId) ?? emptyAppSubscriptionState(appId)
}

/* ── Copy ─────────────────────────────────────────────────────────────────── */

/** The short badge word for a phase. `null` = nothing worth badging. */
export function phaseBadge(
  state: AppSubscriptionState,
): { label: string; tone: string } | null {
  switch (state.phase) {
    case "live":
      return { label: "Subscribed", tone: "text-success bg-success/10" }
    case "pending":
      return { label: "Awaiting payment", tone: "text-warning bg-warning/10" }
    case "renewal-due":
      // "Renewal due" while it still works, "Renewal required" once it doesn't.
      // The old wording was "Renewal required" throughout, which told someone
      // with a week of access left that something was already broken.
      return state.usable
        ? { label: "Renewal due", tone: "text-warning bg-warning/10" }
        : { label: "Renewal required", tone: "text-warning bg-warning/10" }
    case "expired":
      return {
        label: state.subscription?.status === "Suspended" ? "Suspended" : "Expired",
        tone: "text-warning bg-warning/10",
      }
    case "cancelled":
      return { label: "Cancelled", tone: "text-ink-muted bg-surface-high" }
    default:
      return null
  }
}

export function formatTermDate(d: Date | null): string {
  return d
    ? d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : "recently"
}

/**
 * The sentence a customer reads when their application won't open. Written from
 * the phase, so "we never got your money" and "your term is up" can never be
 * swapped for one another again.
 */
export function phaseExplanation(
  state: AppSubscriptionState,
  appTitle: string,
): { title: string; body: string } | null {
  const days = state.daysRemaining
  switch (state.phase) {
    case "pending":
      // A returning customer who re-subscribed after a lapse is also "pending",
      // and telling them their subscription "was created but hasn't been paid
      // for" is the same insult in a different place — they know what they
      // bought; they are waiting on us.
      return state.isRenewal
        ? {
            title: "We're waiting on your payment",
            body: `You've re-subscribed to ${appTitle} but the payment hasn't been confirmed yet, so it isn't back online. Settle the open invoice and your workspace comes straight back — nothing was lost while it was lapsed.`,
          }
        : {
            title: "Your payment hasn't come through",
            body: `The subscription was created but hasn't been paid for, so ${appTitle} isn't active and won't appear in My Apps yet. Settle the open invoice and we'll set your workspace up straight away.`,
          }
    case "renewal-due":
      // Three genuinely different situations, and the old copy collapsed the
      // first two into the past tense — telling someone whose term ends next
      // week that it "ended", which reads as access already lost.
      if (days !== null && days > 0)
        return {
          title: "Your subscription is due for renewal",
          body: `${appTitle} runs until ${formatTermDate(state.endDate)} — ${days === 1 ? "tomorrow" : `${days} days from now`} — and you can keep using it as normal until then. Renewing before that date means nothing is interrupted. This is a renewal of the subscription you already have, not a new purchase.`,
        }
      if (state.usable)
        return {
          title: "Your subscription has run out, but you still have access",
          body: `${appTitle} ended on ${formatTermDate(state.endDate)}. You are inside the grace period, so it still opens${state.accessEndsAt ? ` until ${formatTermDate(state.accessEndsAt)}` : ""} — renew before then and there is no interruption at all.`,
        }
      return {
        title: "Your subscription needs renewing",
        body: `Your subscription for ${appTitle} ended on ${formatTermDate(state.endDate)}, so it's paused rather than gone. Pay the renewal invoice and everything — your data, your team, your settings — comes straight back.`,
      }
    case "expired":
      return state.subscription?.status === "Suspended"
        ? {
            title: "This subscription is suspended",
            body: `${appTitle} has been suspended on your account. Settling any outstanding balance restores it — contact support if you think this is a mistake.`,
          }
        : {
            title: "Your subscription has expired",
            body: `${appTitle} expired on ${formatTermDate(state.endDate)} and access is paused. Renewing restores your workspace exactly as you left it — your data hasn't gone anywhere.`,
          }
    case "cancelled":
      return {
        title: "This subscription was cancelled",
        body: `${appTitle} was cancelled and its term has ended. Subscribing again starts a fresh subscription.`,
      }
    default:
      return null
  }
}
