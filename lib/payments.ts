"use client"

import { useEffect, useRef, useState } from "react"
import { SUB as SUB_PROXY } from "@/services/service"
import { formatMoney } from "@/lib/money"

/**
 * Payment gateway client (Hubtel hosted checkout), per the UI Payment Gateway
 * guide. Three rules: the UI never decides success (it polls backend status);
 * the checkout URL is minted at click-time and never stored; everything goes
 * through the BFF proxy (bearer from the httpOnly cookie).
 */

const SUB = () => SUB_PROXY

// Backend PaymentStatus ints — frozen from the guide.
export const PaymentStatus = {
  Pending: 0,
  Successful: 1,
  Failed: 2,
  Processing: 3,
  Cancelled: 4,
  Refunded: 5,
  UnderReview: 6,
  Declined: 8,
  Expired: 9,
} as const

export type PayUiState =
  | "NEEDS_PAYMENT"
  | "REDIRECTING"
  | "PROCESSING"
  | "CONFIRMED"
  | "FAILED"
  | "UNDER_REVIEW"
  | "CANCELLED"
  | "LAPSED"

export interface CheckoutSession {
  checkoutUrl: string
  checkoutId: string | null
  clientReference: string
  paymentId: string
}

export interface Payment {
  id: string
  organizationSubscriptionId: string
  invoiceId: string | null
  amount: number
  currency: string
  status: number
  checkoutId: string | null
  subscriptionPlanName: string
  organizationName: string
}

export interface InvoiceLite {
  id: string
  amount: number
  currency: string
  status: number
  subscriptionPlanName: string
  dueDate: string
  organizationSubscriptionId: string
  /**
   * Backend `InvoiceType` (see types/invoice.ts). Carried so a bill for a
   * RENEWAL can say so — an unpaid renewal and an unpaid first purchase are the
   * same shape and reading one as the other is exactly the confusion this
   * field exists to prevent.
   */
  invoiceType: number
}

type CheckoutError = { error: string; lapsed?: boolean; alreadyPaid?: boolean }

/** Mint a fresh hosted-checkout session for an open invoice (call at pay-time). */
export async function startCheckout(invoiceId: string): Promise<CheckoutSession | CheckoutError> {
  try {
    const res = await fetch(`${SUB()}api/payment/invoices/${invoiceId}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) {
      const msg = json?.message ?? "We couldn't start the payment. Please try again."
      return {
        error: msg,
        lapsed: /laps/i.test(msg),
        alreadyPaid: /already.*paid|already been paid/i.test(msg),
      }
    }
    const d = json.data ?? {}
    return {
      checkoutUrl: String(d.checkoutUrl ?? ""),
      checkoutId: d.checkoutId ? String(d.checkoutId) : null,
      clientReference: String(d.clientReference ?? ""),
      paymentId: String(d.paymentId ?? ""),
    }
  } catch {
    return { error: "We couldn't reach the payment service. Please try again." }
  }
}

/**
 * DEV-ONLY: settle an invoice without the provider, for local testing. Mirrors
 * a real checkout's return shape so the caller can route through /pay/return.
 * The backend endpoint 404s outside Development, so this is inert in production.
 */
export async function simulatePayment(invoiceId: string): Promise<CheckoutSession | CheckoutError> {
  try {
    const res = await fetch(`${SUB()}api/payment/dev/simulate/${invoiceId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    })
    if (res.status === 404) return { error: "Payment simulation isn't enabled on this server." }
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: json?.message ?? "Simulation failed." }
    const d = json.data ?? {}
    return {
      checkoutUrl: String(d.checkoutUrl ?? ""),
      checkoutId: d.checkoutId ? String(d.checkoutId) : null,
      clientReference: String(d.clientReference ?? ""),
      paymentId: String(d.paymentId ?? ""),
    }
  } catch {
    return { error: "We couldn't reach the payment service." }
  }
}

function toPayment(d: Record<string, unknown>): Payment {
  return {
    id: String(d.id),
    organizationSubscriptionId: String(d.organizationSubscriptionId ?? ""),
    invoiceId: d.invoiceId ? String(d.invoiceId) : null,
    amount: Number(d.amount) || 0,
    currency: (d.currency as string) || "GHS",
    status: Number(d.status),
    checkoutId: d.checkoutId ? String(d.checkoutId) : null,
    subscriptionPlanName: (d.subscriptionPlanName as string) ?? "",
    organizationName: (d.organizationName as string) ?? "",
  }
}

async function getPayment(url: string): Promise<Payment | null> {
  try {
    const res = await fetch(url, { headers: { "Content-Type": "application/json" } })
    const json = await res.json().catch(() => null)
    if (!json?.state || !json.data) return null
    return toPayment(json.data as Record<string, unknown>)
  } catch {
    return null
  }
}

/** Poll by the provider checkout id (used by the return page). */
export const fetchPaymentByCheckout = (checkoutId: string) =>
  getPayment(`${SUB()}api/payment/by-checkout/${encodeURIComponent(checkoutId)}`)

/** Poll by our payment id. */
export const fetchPayment = (paymentId: string) => getPayment(`${SUB()}api/payment/${paymentId}`)

/** Map a payment to its UI state. Null (not yet seen) reads as processing. */
export function payUiState(p: Payment | null): PayUiState {
  if (!p) return "PROCESSING"
  switch (p.status) {
    case PaymentStatus.Successful:
      return "CONFIRMED"
    case PaymentStatus.Failed:
    case PaymentStatus.Declined:
    case PaymentStatus.Expired:
      return "FAILED"
    case PaymentStatus.UnderReview:
      return "UNDER_REVIEW"
    case PaymentStatus.Cancelled:
      return "CANCELLED"
    default:
      return "PROCESSING" // Pending / Processing
  }
}

const TERMINAL: PayUiState[] = ["CONFIRMED", "FAILED", "UNDER_REVIEW", "CANCELLED"]

/**
 * Poll a payment (by checkout id, or by payment id) every 3s until a terminal
 * state or ~90s. Pauses while the tab is hidden. Returns `{ payment, uiState,
 * timedOut }`.
 */
export function usePaymentPoll(id: string | null, opts?: { byPaymentId?: boolean }) {
  const [payment, setPayment] = useState<Payment | null>(null)
  const [timedOut, setTimedOut] = useState(false)
  const startRef = useRef<number>(0)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    startRef.current = Date.now()
    let timer: ReturnType<typeof setTimeout> | null = null

    const tick = async () => {
      if (cancelled) return
      if (typeof document !== "undefined" && document.hidden) {
        timer = setTimeout(tick, 3000)
        return
      }
      const p = opts?.byPaymentId ? await fetchPayment(id) : await fetchPaymentByCheckout(id)
      if (cancelled) return
      if (p) setPayment(p)
      if (TERMINAL.includes(payUiState(p))) return
      if (Date.now() - startRef.current > 90_000) {
        setTimedOut(true)
        return
      }
      timer = setTimeout(tick, 3000)
    }

    void tick()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return { payment, uiState: payUiState(payment), timedOut }
}

function toInvoiceLite(d: Record<string, unknown>): InvoiceLite {
  return {
    id: String(d.id),
    amount: Number(d.amount) || 0,
    currency: (d.currency as string) || "GHS",
    status: Number(d.status),
    subscriptionPlanName: (d.subscriptionPlanName as string) ?? "",
    dueDate: String(d.dueDate ?? ""),
    organizationSubscriptionId: String(d.organizationSubscriptionId ?? ""),
    invoiceType: Number(d.invoiceType) || 0,
  }
}

/**
 * The renewal invoice for a lapsed or renewal-due subscription, raised by the
 * service if none is open yet. A subscription can lapse without one (paid late,
 * or a renewal job missed it), and without this the only way back was buying
 * the application again.
 */
export async function requestRenewalInvoice(
  subscriptionId: string,
): Promise<{ invoice?: InvoiceLite; error?: string }> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/${subscriptionId}/renewal-invoice`,
      { method: "POST", headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state || !json.data)
      return { error: json?.message ?? "We couldn't prepare the renewal invoice." }
    return { invoice: toInvoiceLite(json.data as Record<string, unknown>) }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Every invoice the org has, newest-first order left as the service returns it. */
async function fetchOrgInvoices(orgId: string): Promise<InvoiceLite[]> {
  try {
    const res = await fetch(`${SUB()}api/invoices/by/organization/${orgId}`, {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return []
    return (json.data as Record<string, unknown>[]).map(toInvoiceLite)
  } catch {
    return []
  }
}

/**
 * The org's invoices that are still owed — Pending (1) or Failed (4), the same
 * set `isInvoiceOpen` uses on the Billing page. A failed automated charge counts:
 * that is precisely the invoice needing a manual retry.
 */
export async function fetchOpenInvoices(orgId: string): Promise<InvoiceLite[]> {
  const all = await fetchOrgInvoices(orgId)
  return all.filter((i) => i.status === 1 || i.status === 4)
}

/** Find one invoice for the org (cold pay-link fallback — no get-by-id endpoint). */
export async function fetchInvoice(orgId: string, invoiceId: string): Promise<InvoiceLite | null> {
  const all = await fetchOrgInvoices(orgId)
  return all.find((i) => i.id === invoiceId) ?? null
}

/**
 * Checkout amounts — always both decimals, with the currency SYMBOL. This is the
 * figure someone is about to pay, so it matches what the gateway will charge
 * down to the pesewa.
 */
export const payMoney = (amount: number, currency = "GHS") => formatMoney(amount, currency)
