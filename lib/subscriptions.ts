"use client"

/**
 * Organization subscription helpers (through the BFF proxy → subscription
 * service). Covers: the user's audience, "am I subscribed?", listing an org's
 * subscriptions, starting one, recording its (demo) payment, and cancelling.
 */

import { storage } from "@sibaui/core"
import { ROUTES } from "@/services/service"
import { SUB as SUB_PROXY } from "@/services/service"

const SUB = () => SUB_PROXY

/** Who to stamp on write DTOs (audit `CreatedBy`, required by the base DTO). */
function currentActor(): string {
  const u = storage.getJsonSession("user") as { userName?: string; email?: string } | null
  return u?.userName || u?.email || "customer"
}

/**
 * Where renewal and expiry notices for a new subscription should go.
 *
 * Sent at CHECKOUT because the subscription service has no other way to find an
 * address: it holds no organization record (that lives in the auth service), so
 * a subscription created without one can never be warned before it lapses — the
 * customer's first sign that their term ended is the application refusing to
 * open. This is the one moment the address is in hand.
 */
function currentEmail(): string | undefined {
  const u = storage.getJsonSession("user") as { email?: string } | null
  return u?.email || undefined
}

export type UserAudience = "Individual" | "Organization"

/** The current user's audience, derived from the session's org type. */
export async function getUserAudience(): Promise<UserAudience> {
  try {
    const res = await fetch(ROUTES.session)
    const json = await res.json().catch(() => null)
    return json?.data?.orgType === "Personal" ? "Individual" : "Organization"
  } catch {
    return "Organization"
  }
}

export type SubscriptionStatusName =
  | "Trial"
  | "PendingPayment"
  | "PendingVerification"
  | "Active"
  | "PendingRenewal"
  | "Expired"
  | "Cancelled"
  | "Suspended"
  | "Unknown"

const STATUS_NAMES: Record<number, SubscriptionStatusName> = {
  1: "Trial",
  2: "PendingPayment",
  3: "PendingVerification",
  4: "Active",
  5: "PendingRenewal",
  6: "Expired",
  7: "Cancelled",
  8: "Suspended",
}

export function subscriptionStatusName(v: unknown): SubscriptionStatusName {
  if (typeof v === "string" && v in STATUS_NAMES === false)
    return (v as SubscriptionStatusName) ?? "Unknown"
  return STATUS_NAMES[Number(v)] ?? "Unknown"
}

export interface OrgSubscription {
  id: string
  organizationId: string
  subscriptionPlanId: string
  subscriptionPlanName: string
  status: SubscriptionStatusName
  startDate: string
  endDate: string
  /** True = RenewalType.Auto — renews automatically each period. */
  autoRenew: boolean
  cancelAtPeriodEnd: boolean
  cancellationRequestedAt: string | null
  /** Seats billed and enforced. Always 1 on a flat-rate plan. */
  seatQuantity: number
  /** A lower seat count taking effect at the next renewal, or null. */
  pendingSeatQuantity: number | null
}

/** RenewalType arrives as 1/2 or "Auto"/"Manual" depending on serialization. */
function isAutoRenew(v: unknown): boolean {
  return v === 1 || v === "1" || v === "Auto" || v === undefined || v === null
}

function mapSubscription(s: Record<string, unknown>): OrgSubscription {
  return {
    id: String(s.id),
    organizationId: String(s.organizationId),
    subscriptionPlanId: String(s.subscriptionPlanId),
    subscriptionPlanName: String(s.subscriptionPlanName ?? "Plan"),
    status: subscriptionStatusName(s.status),
    startDate: String(s.startDate ?? ""),
    endDate: String(s.endDate ?? ""),
    autoRenew: isAutoRenew(s.renewalType),
    cancelAtPeriodEnd: Boolean(s.cancelAtPeriodEnd),
    cancellationRequestedAt: s.cancellationRequestedAt
      ? String(s.cancellationRequestedAt)
      : null,
    seatQuantity: Number(s.seatQuantity) || 1,
    pendingSeatQuantity: s.pendingSeatQuantity == null ? null : Number(s.pendingSeatQuantity),
  }
}

/** All of an org's subscriptions. Empty on any failure. */
export async function fetchOrgSubscriptions(orgId: string): Promise<OrgSubscription[]> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/by/organization/${orgId}`,
      { headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return []
    return (json.data as Record<string, unknown>[]).map(mapSubscription)
  } catch {
    return []
  }
}

/**
 * Whether the org has ANY live-dated subscription row for an app.
 *
 * Deliberately weak: the service answers this from the dates alone, so a
 * subscription that was created but never paid for counts. That makes it useful
 * for "don't sell them the same thing twice" and useless for "may they open it" —
 * use `fetchAppEntitlement` for the second question.
 */
export async function checkSubscribed(orgId: string, appId: string): Promise<boolean> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/check/${orgId}/${appId}`,
      { headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    return json?.state === true && json?.data === true
  } catch {
    return false
  }
}

/**
 * What an organization's subscription for one application is worth right now:
 * REPLACED — see `lib/app-subscription-state.ts`.
 *
 * The three-member answer this used to return (none / pending / live) was built
 * on `checkSubscribed`, which reads the DATES alone. That was wrong in the case
 * that matters most: a term that had ended, and a renewal invoice awaiting
 * payment, both landed on `pending` — so the app modal told a long-standing
 * customer that their original purchase had never been paid for, with no hint
 * that what it actually wanted was a renewal. Renewal is a distinct fact and
 * only the subscription STATUS can see it, so the calculation moved to a module
 * that reads the subscription rows instead of a boolean.
 */

const CYCLE_MONTHS: Record<number, number> = { 1: 1, 2: 3, 3: 6, 4: 12 }

export interface CreateSubscriptionInput {
  organizationId: string
  organizationName: string
  planId: string
  billingCycle: number
  paymentMethod?: number
  /** Auto-renewal — ON by default; the subscriber can switch it off. */
  autoRenew?: boolean
  /**
   * Seats to buy on a per-seat plan. Omit on flat-rate plans; omit on a per-seat
   * plan and the server uses the plan's minimum.
   */
  seatQuantity?: number
}

/** Start a subscription. Returns the new subscription + invoice ids, or an error. */
export async function createSubscription(
  input: CreateSubscriptionInput,
): Promise<{ subscriptionId: string; invoiceId: string | null } | { error: string }> {
  const start = new Date()
  const end = new Date(start)
  end.setMonth(end.getMonth() + (CYCLE_MONTHS[input.billingCycle] ?? 1))
  const body = {
    organizationId: input.organizationId,
    organizationName: input.organizationName,
    subscriptionPlanId: input.planId,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    renewalType: input.autoRenew === false ? 2 : 1, // Auto unless explicitly opted out
    paymentMethod: input.paymentMethod ?? 2, // Manual
    seatQuantity: input.seatQuantity,
    idempotencyKey: `sub-${input.organizationId}-${input.planId}-${start.getTime()}`,
    createdBy: currentActor(),
    // The billing contact. Omitted, the service has nobody to warn two days
    // before this subscription runs out.
    notificationEmail: currentEmail(),
  }
  try {
    const res = await fetch(`${SUB()}api/organization/subscriptions/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: json?.message ?? "We couldn't start your subscription." }
    const data = (json.data ?? {}) as Record<string, unknown>
    const sub = (data.subscription ?? data.Subscription ?? {}) as Record<string, unknown>
    const inv = (data.invoice ?? data.Invoice ?? {}) as Record<string, unknown>
    return {
      subscriptionId: String(sub.id ?? ""),
      invoiceId: inv.id ? String(inv.id) : null,
    }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** What the server did with a seat-change request. */
export type SeatChangeOutcome = "NoChange" | "InvoiceIssued" | "ScheduledForRenewal"

export interface SeatChangeResult {
  outcome: SeatChangeOutcome
  /** Seats in force right now — unchanged until a top-up invoice is paid. */
  currentSeatQuantity: number
  /** Seats scheduled for the next renewal, when a reduction was requested. */
  pendingSeatQuantity: number | null
  /** The prorated top-up invoice to pay. Present only on `InvoiceIssued`. */
  invoice: { id: string; amount: number; invoiceNumber: string } | null
}

const SEAT_OUTCOMES: Record<number, SeatChangeOutcome> = {
  0: "NoChange",
  1: "InvoiceIssued",
  2: "ScheduledForRenewal",
}

/**
 * Change a per-seat subscription's seat count.
 *
 * Adding seats returns a prorated invoice that must be paid before the seats
 * become usable; removing them returns no invoice and takes effect at the next
 * renewal. Callers must branch on `outcome` rather than assuming an invoice.
 */
export async function changeSeats(
  subscriptionId: string,
  seatQuantity: number,
): Promise<SeatChangeResult | { error: string }> {
  try {
    const res = await fetch(`${SUB()}api/organization/subscriptions/${subscriptionId}/seats`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seatQuantity }),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: json?.message ?? "We couldn't change your seats." }

    const d = (json.data ?? {}) as Record<string, unknown>
    const inv = d.invoice as Record<string, unknown> | null

    return {
      // The enum serializes as a number or a name depending on configuration.
      outcome:
        typeof d.outcome === "string"
          ? (d.outcome as SeatChangeOutcome)
          : SEAT_OUTCOMES[Number(d.outcome)] ?? "NoChange",
      currentSeatQuantity: Number(d.currentSeatQuantity) || 1,
      pendingSeatQuantity: d.pendingSeatQuantity == null ? null : Number(d.pendingSeatQuantity),
      invoice: inv?.id
        ? {
            id: String(inv.id),
            amount: Number(inv.amount) || 0,
            invoiceNumber: String(inv.invoiceNumber ?? ""),
          }
        : null,
    }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Record a (demo) payment against an invoice and activate the subscription. */
export async function payInvoice(invoiceId: string, reference: string): Promise<string | null> {
  const body = {
    invoiceId,
    activateSubscription: true,
    paymentReference: reference,
    datePaid: new Date().toISOString(),
    createdBy: currentActor(),
  }
  try {
    const res = await fetch(`${SUB()}api/invoices/payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return json?.message ?? "Payment could not be recorded."
    return null
  } catch {
    return "We couldn't reach the server. Please try again."
  }
}

/**
 * Cancel a subscription at the end of the current period (industry standard:
 * access continues until the paid period lapses; nothing renews after).
 * Returns the success message, or an error under `error`.
 */
export async function cancelSubscription(
  subscriptionId: string,
  reason?: string,
): Promise<{ message?: string; error?: string }> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/${subscriptionId}/cancel`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason ?? "", createdBy: currentActor() }),
      },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: json?.message ?? "We couldn't cancel the subscription." }
    return { message: json?.message ?? "Your subscription will not renew." }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Resume a subscription whose cancellation was scheduled but hasn't taken effect. */
export async function resumeSubscription(
  subscriptionId: string,
): Promise<{ message?: string; error?: string }> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/${subscriptionId}/cancel/undo`,
      { method: "POST", headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: json?.message ?? "We couldn't resume the subscription." }
    return { message: json?.message ?? "Your subscription will continue to renew." }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Turn auto-renewal on/off for a subscription. */
export async function setAutoRenew(
  subscriptionId: string,
  autoRenew: boolean,
): Promise<{ message?: string; error?: string }> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/${subscriptionId}/renewal-preference`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoRenew }),
      },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state)
      return { error: json?.message ?? "We couldn't update the renewal preference." }
    return { message: json?.message }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}
