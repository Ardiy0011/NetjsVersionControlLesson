"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import {
  ArrowRight,
  BadgeCheck,
  Building,
  CalendarClock,
  CreditCard,
  Loader2,
  ReceiptText,
  RefreshCw,
  Wallet,
} from "lucide-react"
import { storage } from "@sibaui/core"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useNotifications } from "@/config/hooks/notification.hooks"
import { fetchAllPlans, type Plan } from "@/lib/plans"
import { requestRenewalInvoice } from "@/lib/payments"
import {
  fetchOrgSubscriptions,
  setAutoRenew,
  type OrgSubscription,
} from "@/lib/subscriptions"
import { formatCurrency, formatDate } from "@/utils/formatters"
import { currencySymbol } from "@/lib/money"
import { Invoice, InvoiceStatus } from "@/types/invoice"
import { isInvoiceOpen, isInvoiceOverdue, isRenewalInvoice } from "@/lib/invoice-status"
import type { UserOrganization } from "@/types/organization"

/**
 * Billing header row — three tiles:
 *   1 · a diagonal, swirling signature-gradient card compactly listing the
 *       organization's current subscriptions (with their auto-renew switches,
 *       so renewal control stays on the Billing page);
 *   2 · a white "next payment" card — the soonest open invoice, ready to pay;
 *   3 · the billing & payment info side bar.
 * Typography follows the app's scale: label-sized captions, body-md rows, one
 * display figure for the amount.
 */

const LIVE = ["Trial", "Active", "PendingRenewal"] as const

/** Statuses where the customer owes a RENEWAL rather than a first payment. */
const NEEDS_RENEWAL = ["PendingRenewal", "Expired"] as const

const DAY_MS = 86_400_000

/** Whole days until an ISO date; negative once it has passed, null if unusable. */
function daysUntil(iso: string): number | null {
  const t = Date.parse(iso)
  return Number.isFinite(t) ? Math.ceil((t - Date.now()) / DAY_MS) : null
}

/**
 * How a subscription's term reads on the Billing page: how long is left, or how
 * long ago it ran out.
 *
 * Billing used to say nothing at all about the term — it listed subscriptions
 * and it listed invoices, and a customer whose year had quietly lapsed could
 * read the whole page without learning that. The renewal is the single most
 * consequential thing on this screen, so it is stated in words, not left to be
 * inferred from an unexplained open invoice.
 */
function termNote(sub: OrgSubscription): { text: string; urgent: boolean } | null {
  if ((NEEDS_RENEWAL as readonly string[]).includes(sub.status))
    return { text: "Renewal required", urgent: true }
  const days = daysUntil(sub.endDate)
  if (days === null) return null
  if (days < 0) return { text: "Renewal required", urgent: true }
  if (days === 0) return { text: "Expires today", urgent: true }
  if (days === 1) return { text: "Expires tomorrow", urgent: true }
  if (days <= 14) return { text: `Expires in ${days} days`, urgent: days <= 2 }
  return null
}

export function BillingOverview({
  invoices,
  onPay,
  onInvoicesChanged,
}: {
  invoices: Invoice[] | undefined
  onPay: (p: { id: string; amount: number; plan?: string }) => void
  /** Called after renewal invoices are raised, so the page refetches its list. */
  onInvoicesChanged?: () => void
}) {
  const notifications = useNotifications()
  const [orgName, setOrgName] = useState("")
  const [subs, setSubs] = useState<OrgSubscription[] | null>(null)
  const [planMap, setPlanMap] = useState<Map<string, Plan>>(new Map())
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [raisingRenewals, setRaisingRenewals] = useState(false)

  const reload = useCallback(async (orgId: string) => {
    const [s, plans] = await Promise.all([fetchOrgSubscriptions(orgId), fetchAllPlans()])
    setSubs(s)
    setPlanMap(new Map(plans.map((p) => [p.id, p])))
  }, [])

  useEffect(() => {
    const org = storage.getJsonSession("ouid") as UserOrganization | null
    setOrgName(org?.organizationName ?? "")
    if (org?.organizationId) void reload(org.organizationId)
    else setSubs([])
  }, [reload])

  const toggle = async (sub: OrgSubscription) => {
    if (togglingId) return
    setTogglingId(sub.id)
    const r = await setAutoRenew(sub.id, !sub.autoRenew)
    setTogglingId(null)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    if (r.message) notifications.success(r.message)
    const org = storage.getJsonSession("ouid") as UserOrganization | null
    if (org?.organizationId) void reload(org.organizationId)
  }

  const live = (subs ?? []).filter((s) => (LIVE as readonly string[]).includes(s.status))

  /**
   * Subscriptions whose term is over — by status, or by a date the expiry job
   * hasn't caught up with yet. These do NOT all appear in the tile above
   * (Expired isn't a "current" subscription), and an expired subscription that
   * appears nowhere on the Billing page is exactly how a lapse goes unnoticed.
   */
  const lapsed = (subs ?? []).filter(
    (s) =>
      (NEEDS_RENEWAL as readonly string[]).includes(s.status) ||
      (["Active", "Trial"].includes(s.status) && (daysUntil(s.endDate) ?? 1) < 0),
  )

  // The soonest open invoice = the next payment. "Open" covers a failed
  // automated charge as well as an unpaid one — both are still owed.
  const openInvoices = (invoices ?? [])
    .filter(isInvoiceOpen)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
  const next = openInvoices[0]
  /**
   * Lapsed subscriptions with no open invoice to pay. A term can run out without
   * one being raised, and the banner below then pointed at "the renewal invoice
   * below" while the page said "You're all paid up".
   */
  const lapsedWithoutInvoice =
    invoices === undefined
      ? [] // still loading; don't offer to raise invoices that may already exist
      : lapsed.filter((s) => !openInvoices.some((i) => i.organizationSubscriptionId === s.id))

  const raiseRenewals = async () => {
    if (raisingRenewals) return
    setRaisingRenewals(true)
    const results = await Promise.all(lapsedWithoutInvoice.map((s) => requestRenewalInvoice(s.id)))
    setRaisingRenewals(false)
    const failed = results.find((r) => r.error)
    if (failed?.error) notifications.error(failed.error)
    onInvoicesChanged?.()
  }

  const lastPaid = (invoices ?? [])
    .filter((i) => i.status === InvoiceStatus.Paid)
    .sort(
      (a, b) =>
        new Date(b.paymentDate ?? b.dueDate).getTime() -
        new Date(a.paymentDate ?? a.dueDate).getTime(),
    )[0]

  return (
    <>
    {/* Renewal notice — above everything, because it is the only thing on this
        page that has already cost the customer access. Named as a RENEWAL: the
        open invoice underneath it is identical in shape to a first-purchase one,
        and reading it as that is what sends people looking for a purchase that
        never failed. */}
    {lapsed.length > 0 && (
      <div className="border-warning/40 bg-warning/5 mb-4 rounded-xl border p-4">
        <div className="flex flex-wrap items-start gap-3">
          <span className="bg-warning/10 text-warning mt-0.5 grid size-8 shrink-0 place-items-center rounded-md">
            <RefreshCw className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-ink text-sm font-medium">
              {lapsed.length === 1
                ? `${planMap.get(lapsed[0].subscriptionPlanId)?.applicationName ?? lapsed[0].subscriptionPlanName} needs renewing`
                : `${lapsed.length} subscriptions need renewing`}
            </p>
            <p className="text-ink-muted mt-0.5 text-xs leading-relaxed">
              {lapsed.length === 1
                ? `The term ended on ${formatDate(lapsed[0].endDate)}. `
                : "Their terms have ended. "}
              This is a renewal of a subscription you already hold, not a new purchase —{" "}
              {lapsedWithoutInvoice.length > 0
                ? "renew to raise the invoice, pay it, and access comes straight back, workspace and data intact."
                : "pay the renewal invoice below and access comes straight back, workspace and data intact."}
            </p>
          </div>
          {lapsedWithoutInvoice.length > 0 ? (
            <Button
              size="sm"
              className="btn-siba-primary shrink-0 border-0"
              disabled={raisingRenewals}
              aria-busy={raisingRenewals}
              onClick={() => void raiseRenewals()}
            >
              <RefreshCw className={cn("size-4", raisingRenewals && "animate-spin")} />
              {raisingRenewals ? "Preparing…" : "Renew now"}
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline" className="shrink-0">
              <Link href="/apps">Back to My Apps</Link>
            </Button>
          )}
        </div>
      </div>
    )}

    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr_0.9fr]">
      {/* ── 1 · Current subscriptions — swirling diagonal gradient ─────────── */}
      <section
        className="relative overflow-hidden rounded-xl p-5 text-white"
        style={{
          background: [
            "radial-gradient(130% 95% at 88% -12%, rgba(255,255,255,0.28) 0%, transparent 52%)",
            "radial-gradient(110% 130% at -12% 112%, rgba(1,32,96,0.6) 0%, transparent 58%)",
            "radial-gradient(70% 70% at 55% 55%, rgba(13,153,240,0.35) 0%, transparent 65%)",
            "linear-gradient(135deg, var(--primary-from) 0%, var(--primary-to) 100%)",
          ].join(", "),
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
            <BadgeCheck className="size-4" />
            Current subscriptions
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
              {subs === null ? "…" : live.length}
            </span>
          </h3>
          <Link
            href="/apps/subscriptions"
            className="flex items-center gap-1 text-xs font-medium text-white/85 transition-colors duration-200 hover:text-white"
          >
            Manage
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="mt-4 space-y-2.5">
          {subs === null ? (
            [0, 1].map((i) => <Skeleton key={i} className="h-6 w-full bg-white/20" />)
          ) : live.length === 0 ? (
            <p className="text-sm leading-relaxed text-white/85">
              Nothing active yet —{" "}
              <Link href="/apps/store" className="font-semibold underline underline-offset-2">
                browse the App Store
              </Link>
              .
            </p>
          ) : (
            live.slice(0, 4).map((sub) => {
              const plan = planMap.get(sub.subscriptionPlanId)
              const term = termNote(sub)
              return (
                <div key={sub.id} className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        term?.urgent
                          ? "bg-amber-300"
                          : sub.cancelAtPeriodEnd
                            ? "bg-amber-300"
                            : "bg-emerald-300",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {plan?.applicationName ? `${plan.applicationName} · ` : ""}
                        {sub.subscriptionPlanName}
                      </p>
                      {/* The term, in words. A subscription in its last two days
                          and one with ten months left look identical without it. */}
                      {term && (
                        <p
                          className={cn(
                            "truncate text-[11px]",
                            term.urgent ? "font-semibold text-amber-200" : "text-white/70",
                          )}
                        >
                          {term.text}
                          {sub.status !== "Expired" && ` · ends ${formatDate(sub.endDate)}`}
                        </p>
                      )}
                    </div>
                  </div>
                  {/* Auto-renewal stays controllable right here on Billing. */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={sub.autoRenew}
                    aria-label={`Auto-renew ${sub.subscriptionPlanName}`}
                    title={sub.cancelAtPeriodEnd ? "Cancellation scheduled" : "Auto-renew"}
                    disabled={sub.cancelAtPeriodEnd || togglingId === sub.id}
                    onClick={() => void toggle(sub)}
                    className={cn(
                      "relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-40",
                      sub.autoRenew ? "bg-white/90" : "bg-white/25",
                    )}
                  >
                    {togglingId === sub.id ? (
                      <Loader2 className="mx-auto size-2.5 animate-spin text-[#0b7fd0]" />
                    ) : (
                      <span
                        className={cn(
                          "inline-block size-3 rounded-full transition-transform duration-200",
                          sub.autoRenew ? "translate-x-[14px] bg-[#0b7fd0]" : "translate-x-0.5 bg-white",
                        )}
                      />
                    )}
                  </button>
                </div>
              )
            })
          )}
          {live.length > 4 && (
            <p className="text-[11px] text-white/70">+ {live.length - 4} more in Subscriptions</p>
          )}
        </div>
      </section>

      {/* ── 2 · Next payment — white card ──────────────────────────────────── */}
      <section className="border-outline/70 bg-surface-lowest flex flex-col rounded-xl border p-5">
        <h3 className="text-ink-muted flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
          <CalendarClock className="text-link size-4" />
          Next payment
        </h3>

        {invoices === undefined ? (
          <div className="mt-4">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="mt-2 h-3 w-40" />
          </div>
        ) : next ? (
          <>
            <p className="font-display text-ink mt-3 text-3xl font-bold tracking-tight">
              {formatCurrency(next.amount, next.currency || "GHS")}
            </p>
            <p className="text-ink-muted mt-1 text-sm">
              {/* "Renewal for X" rather than bare "X". The amount and the plan
                  name are identical on a first invoice and a renewal one; this
                  clause is the only thing that tells them apart here. */}
              {isRenewalInvoice(next) ? "Renewal for " : ""}
              {next.subscriptionPlanName || next.invoiceNumber} · due {formatDate(next.dueDate)}
              {isInvoiceOverdue(next) && (
                <span className="bg-alert/10 text-alert ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                  Overdue
                </span>
              )}
            </p>
            <div className="mt-auto pt-4">
              <Button
                onClick={() =>
                  onPay({
                    id: next.id as string,
                    amount: next.amount,
                    plan: next.subscriptionPlanName,
                  })
                }
                className="btn-siba-primary border-0"
              >
                <Wallet className="mr-1.5 size-4" />
                {isRenewalInvoice(next) ? "Renew now" : "Pay now"}
              </Button>
            </div>
          </>
        ) : (
          <div className="mt-3">
            <p className="font-display text-ink text-2xl font-bold tracking-tight">
              You&apos;re all paid up
            </p>
            <p className="text-ink-muted mt-1 text-sm leading-relaxed">
              No open invoices — the next one appears here when a renewal comes around.
            </p>
          </div>
        )}
      </section>

      {/* ── 3 · Billing & payment info bar ─────────────────────────────────── */}
      <aside className="border-outline/70 bg-surface-low rounded-xl border p-5">
        <h3 className="text-ink-muted flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
          <ReceiptText className="text-link size-4" />
          Billing &amp; payment info
        </h3>

        <dl className="mt-3 space-y-3 text-sm">
          <div className="flex items-start gap-2.5">
            <Building className="text-ink-muted mt-0.5 size-4 shrink-0" />
            <div className="min-w-0">
              <dt className="text-ink-muted text-[11px]">Billing account</dt>
              <dd className="text-ink truncate font-medium">{orgName || "—"}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <CreditCard className="text-ink-muted mt-0.5 size-4 shrink-0" />
            <div>
              <dt className="text-ink-muted text-[11px]">Payment methods</dt>
              <dd className="text-ink font-medium">Mobile money &amp; card</dd>
              {/* The symbol, like everywhere else — this line is read as a label
                  for the amounts above it, so it should match them. */}
              <dd className="text-ink-muted text-[11px]">
                Secure Hubtel checkout · {currencySymbol("GHS")}
              </dd>
            </div>
          </div>
          {lastPaid && (
            <div className="flex items-start gap-2.5">
              <RefreshCw className="text-ink-muted mt-0.5 size-4 shrink-0" />
              <div>
                <dt className="text-ink-muted text-[11px]">Last payment</dt>
                <dd className="text-ink font-medium">
                  {formatCurrency(lastPaid.amount, lastPaid.currency || "GHS")}
                  <span className="text-ink-muted font-normal">
                    {" "}
                    · {formatDate(lastPaid.paymentDate ?? lastPaid.dueDate)}
                  </span>
                </dd>
              </div>
            </div>
          )}
        </dl>
      </aside>
    </div>
    </>
  )
}
