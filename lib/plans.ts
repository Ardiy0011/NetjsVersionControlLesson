"use client"

import { normalizeAudience, type AppAudience } from "@/lib/apps"
import { formatMoney } from "@/lib/money"
import { SUB as SUB_PROXY } from "@/services/service"

/**
 * Subscription plans for an application (through the BFF proxy → subscription
 * service). A plan carries a fixed price + billing cycle; the customer subscribes
 * an organization to it.
 */

const SUB = () => SUB_PROXY

/** PricingModel, mirroring the subscription service. */
export const PRICING_MODEL = {
  FlatRate: 1,
  PerSeat: 2,
} as const

export interface Plan {
  id: string
  applicationId: string
  applicationName: string
  name: string
  description: string | null
  /**
   * The UNIT price per billing cycle — the whole subscription on a flat-rate plan,
   * ONE SEAT on a per-seat plan. Never show this as the price without checking
   * `pricingModel`; use `planTotal` to get what the customer actually pays.
   */
  price: number
  currencyCode: string
  billingCycle: number // 1 Monthly, 2 Quarterly, 3 SemiAnnual, 4 Annual
  trialPeriod: number // days (0 = none)
  /**
   * Days of continued access after the term ends, while a renewal is settled.
   *
   * Needed to answer "may they open this right now?" the same way the service's
   * `OrganizationSubscription.IsActive()` does — see `lib/app-subscription-state`.
   */
  gracePeriod: number
  maxUsers: number | null // null = unlimited (flat-rate plans only)
  audience: AppAudience
  /**
   * 1 = flat rate, 2 = per seat. A property of the PLAN, so one application can
   * offer a flat-rate free tier beside per-seat paid ones.
   */
  pricingModel: number
  /** Fewest seats this plan can be bought with (per-seat plans). */
  minSeats: number
  /** Most seats this plan can be bought with; null = no ceiling (per-seat plans). */
  maxSeats: number | null
}

function mapPlan(p: Record<string, unknown>): Plan {
  return {
    id: String(p.id),
    applicationId: String(p.applicationId),
    applicationName: String(p.applicationName ?? ""),
    name: String(p.name ?? "Plan"),
    description: (p.description as string) ?? null,
    price: Number(p.price) || 0,
    currencyCode: (p.currencyCode as string) || "GHS",
    billingCycle: Number(p.billingCycle) || 1,
    trialPeriod: Number(p.trialPeriod) || 0,
    gracePeriod: Number(p.gracePeriod) || 0,
    maxUsers: p.maxUsers == null ? null : Number(p.maxUsers),
    audience: normalizeAudience(p.audience),
    // Default to flat rate so a service that predates these fields still renders
    // its plans correctly rather than showing a seat picker for a fixed price.
    pricingModel: Number(p.pricingModel) || PRICING_MODEL.FlatRate,
    minSeats: Number(p.minSeats) || 1,
    maxSeats: p.maxSeats == null ? null : Number(p.maxSeats),
  }
}

/** Whether this plan is sold by the seat. */
export function isPerSeat(p: Plan): boolean {
  return p.pricingModel === PRICING_MODEL.PerSeat
}

/**
 * What the customer pays per billing cycle for `seats` seats. The single place the
 * pricing-card total, the checkout amount and the seat-change preview agree.
 */
export function planTotal(p: Plan, seats: number): number {
  return isPerSeat(p) ? p.price * Math.max(1, seats) : p.price
}

/** Seats a plan card should start on — its minimum. */
export function defaultSeats(p: Plan): number {
  return isPerSeat(p) ? Math.max(1, p.minSeats) : 1
}

/** Clamps a seat count into the plan's permitted range. */
export function clampSeats(p: Plan, seats: number): number {
  const min = Math.max(1, p.minSeats)
  const bounded = Number.isFinite(seats) ? Math.floor(seats) : min
  return Math.min(p.maxSeats ?? Number.MAX_SAFE_INTEGER, Math.max(min, bounded))
}

/** Active plans for one application, cheapest first. Empty on any failure. */
export async function fetchPlansForApp(appId: string): Promise<Plan[]> {
  try {
    const res = await fetch(`${SUB()}api/subscriptionplan/by/application/${appId}`, {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return []
    return (json.data as Record<string, unknown>[])
      .filter((p) => p.isActive !== false)
      .map(mapPlan)
      .sort((a, b) => a.price - b.price)
  } catch {
    return []
  }
}

/**
 * Every subscription plan across all applications, inactive ones included.
 *
 * Callers use this to resolve the plan behind a subscription the org already
 * holds. Switching a plan off stops new sales; it must not orphan the
 * customers still on it — that is what made a paid subscription vanish from My
 * Apps and show in Billing with no application name. Plans offered for sale
 * come from `fetchPlansForApp`, which keeps the active-only filter.
 */
export async function fetchAllPlans(): Promise<Plan[]> {
  try {
    const res = await fetch(`${SUB()}api/subscriptionplan/with/related/data`, {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return []
    return (json.data as Record<string, unknown>[])
      .map(mapPlan)
      .sort((a, b) =>
        a.applicationName === b.applicationName
          ? a.price - b.price
          : a.applicationName.localeCompare(b.applicationName),
      )
  } catch {
    return []
  }
}

/** BillingCycle → short label and per-period suffix. */
export const BILLING_CYCLE_NAME: Record<number, string> = {
  1: "monthly",
  2: "quarterly",
  3: "semi-annual",
  4: "annual",
}
export const BILLING_CYCLE_PER: Record<number, string> = {
  1: "mo",
  2: "qtr",
  3: "6mo",
  4: "yr",
}

/**
 * Plan-price formatter — "Free" for 0, otherwise the symbol form, e.g. "GH₵1,234".
 *
 * Whole amounts stay whole (no forced ".00") because these are shelf prices and
 * a price list reads better without trailing zeros; `payMoney` is the one that
 * always shows both decimals, since that is an amount being handed over.
 */
export const money = (amount: number, currency = "GHS") =>
  amount === 0
    ? "Free"
    : formatMoney(amount, currency, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      })
