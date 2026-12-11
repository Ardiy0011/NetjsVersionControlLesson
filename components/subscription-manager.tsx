"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  Building,
  Calendar,
  Loader2,
  Package,
  RefreshCw,
  User,
  Users,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { PaymentModal } from "@/components/payment-modal"
import { cn } from "@/lib/utils"
import { useNotifications } from "@/config/hooks/notification.hooks"
import { clampSeats, fetchAllPlans, isPerSeat, money, planTotal, type Plan } from "@/lib/plans"
import {
  cancelSubscription,
  changeSeats,
  fetchOrgSubscriptions,
  resumeSubscription,
  setAutoRenew,
  type OrgSubscription,
  type SubscriptionStatusName,
} from "@/lib/subscriptions"
import { fetchMyOrganizations, type MyOrganization } from "@/lib/organizations"
import { fetchOrgOverview, type OrgRoleName } from "@/lib/org-management"

/**
 * Subscription management — the industry-standard self-service surface:
 *   · every organization the user belongs to, with its subscriptions
 *   · auto-renewal on/off per subscription
 *   · cancel (at period end, with confirmation + optional reason) and resume
 * Shared by the Subscriptions page (full) and the Billing page (compact).
 */

export interface OrgWithSubscriptions {
  org: MyOrganization
  subs: OrgSubscription[]
  /**
   * The signed-in user's role in THIS organization. Buying seats spends the
   * organization's money, so the control is only offered to an Owner/Admin — the
   * server refuses it either way, but a button that always errors is worse than no
   * button.
   */
  myRole: OrgRoleName
}

const STATUS_STYLE: Record<SubscriptionStatusName, string> = {
  Trial: "bg-link/10 text-link",
  PendingPayment: "bg-warning/10 text-warning",
  PendingVerification: "bg-warning/10 text-warning",
  Active: "bg-success/10 text-success",
  PendingRenewal: "bg-warning/10 text-warning",
  Expired: "bg-surface-high text-ink-muted",
  Cancelled: "bg-surface-high text-ink-muted",
  Suspended: "bg-alert/10 text-alert",
  Unknown: "bg-surface-high text-ink-muted",
}

const STATUS_LABEL: Record<SubscriptionStatusName, string> = {
  Trial: "Trial",
  PendingPayment: "Pending payment",
  PendingVerification: "Pending verification",
  Active: "Active",
  PendingRenewal: "Renewal due",
  Expired: "Expired",
  Cancelled: "Cancelled",
  Suspended: "Suspended",
  Unknown: "Unknown",
}

/** Statuses where managing renewal/cancellation still makes sense. */
const LIVE: SubscriptionStatusName[] = ["Trial", "Active", "PendingRenewal"]

const fmtDate = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
}

/** Load every org the user belongs to together with its subscriptions. */
export function useMySubscriptions() {
  const [groups, setGroups] = useState<OrgWithSubscriptions[] | null>(null)
  const [planApp, setPlanApp] = useState<Map<string, Plan>>(new Map())

  const reload = useCallback(async () => {
    const [orgs, plans] = await Promise.all([fetchMyOrganizations(), fetchAllPlans()])
    setPlanApp(new Map(plans.map((p) => [p.id, p])))
    const list = orgs ?? []
    const withSubs = await Promise.all(
      list.map(async (org) => {
        const [subs, overview] = await Promise.all([
          fetchOrgSubscriptions(org.organizationId),
          fetchOrgOverview(org.organizationId),
        ])
        // Default to the least privileged role: a lookup that failed must not be
        // read as permission.
        return { org, subs, myRole: overview.data?.myRole ?? ("User" as OrgRoleName) }
      }),
    )
    setGroups(withSubs)
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  return { groups, planApp, reload }
}

/* ── Seat control (per-seat subscriptions only) ─────────────────────────── */

/**
 * Seat count for one live per-seat subscription.
 *
 * The two directions are not symmetric and the UI must not pretend they are.
 * ADDING seats produces a prorated invoice and the seats only arrive once it is
 * paid, so this hands the invoice to the existing checkout modal. REMOVING them
 * is scheduled for the next renewal — no invoice, no refund, and the current
 * count keeps working until then.
 */
function SeatControl({
  sub,
  plan,
  onChanged,
}: {
  sub: OrgSubscription
  plan: Plan
  onChanged: () => void
}) {
  const notifications = useNotifications()
  const [seats, setSeatsState] = useState(sub.pendingSeatQuantity ?? sub.seatQuantity)
  const [busy, setBusy] = useState(false)
  const [payModal, setPayModal] = useState<{ invoiceId: string; amount: number } | null>(null)

  // Re-sync when the row reloads (a paid top-up, or a scheduled change landing).
  useEffect(() => {
    setSeatsState(sub.pendingSeatQuantity ?? sub.seatQuantity)
  }, [sub.seatQuantity, sub.pendingSeatQuantity])

  const effective = sub.pendingSeatQuantity ?? sub.seatQuantity
  const dirty = seats !== effective
  const min = Math.max(1, plan.minSeats)

  const apply = async () => {
    setBusy(true)
    const r = await changeSeats(sub.id, seats)
    setBusy(false)

    if ("error" in r) {
      notifications.error(r.error)
      return
    }

    if (r.outcome === "InvoiceIssued" && r.invoice) {
      setPayModal({ invoiceId: r.invoice.id, amount: r.invoice.amount })
      return
    }

    if (r.outcome === "ScheduledForRenewal") {
      notifications.success(
        `Your seats drop to ${r.pendingSeatQuantity} at your next renewal. You keep ${r.currentSeatQuantity} until then.`,
      )
    }

    onChanged()
  }

  return (
    <>
      <div className="border-outline/50 mt-3 border-t pt-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-ink-muted flex items-center gap-1.5 text-xs">
            <Users className="size-3.5" />
            <span>
              <span className="text-ink font-semibold">{sub.seatQuantity}</span> seat
              {sub.seatQuantity === 1 ? "" : "s"} at {money(plan.price, plan.currencyCode)} each
              {" — "}
              {money(planTotal(plan, sub.seatQuantity), plan.currencyCode)} per cycle
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              aria-label="Remove a seat"
              disabled={busy || seats <= min}
              onClick={() => setSeatsState(clampSeats(plan, seats - 1))}
            >
              −
            </Button>
            <input
              type="number"
              inputMode="numeric"
              aria-label="Seats"
              className="border-outline/70 bg-surface-lowest text-ink w-16 rounded-md border px-2 py-1 text-center text-sm"
              value={seats}
              min={min}
              max={plan.maxSeats ?? undefined}
              disabled={busy}
              onChange={(e) => setSeatsState(clampSeats(plan, Number(e.target.value)))}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              aria-label="Add a seat"
              disabled={busy || (plan.maxSeats != null && seats >= plan.maxSeats)}
              onClick={() => setSeatsState(clampSeats(plan, seats + 1))}
            >
              +
            </Button>
            <Button size="sm" onClick={apply} disabled={busy || !dirty}>
              {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
              Update seats
            </Button>
          </div>
        </div>

        {sub.pendingSeatQuantity != null && (
          <p className="text-ink-muted mt-2 text-xs">
            Dropping to {sub.pendingSeatQuantity} seats on {fmtDate(sub.endDate)}.
          </p>
        )}

        {dirty && seats > sub.seatQuantity && (
          <p className="text-ink-muted mt-2 text-xs">
            Adding {seats - sub.seatQuantity} seat{seats - sub.seatQuantity === 1 ? "" : "s"} — you
            will be charged for the rest of this billing period only.
          </p>
        )}
      </div>

      {payModal && (
        <PaymentModal
          invoiceId={payModal.invoiceId}
          amount={payModal.amount}
          currency={plan.currencyCode}
          plan={`${plan.name} — ${seats} seats`}
          onClose={() => {
            setPayModal(null)
            // Reload either way: the invoice may have been paid in another tab,
            // and a stale seat count here would misprice the next change.
            onChanged()
          }}
          onConfirmed={() => {
            setPayModal(null)
            notifications.success(`You now have ${seats} seats.`)
            onChanged()
          }}
        />
      )}
    </>
  )
}

/* ── Cancel confirmation dialog ─────────────────────────────────────────── */

function CancelDialog({
  sub,
  appName,
  onClose,
  onCancelled,
}: {
  sub: OrgSubscription
  appName: string | null
  onClose: () => void
  onCancelled: (message: string) => void
}) {
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirm = async () => {
    setBusy(true)
    setError(null)
    const r = await cancelSubscription(sub.id, reason.trim() || undefined)
    setBusy(false)
    if (r.error) {
      setError(r.error)
      return
    }
    onCancelled(r.message ?? "Your subscription will not renew.")
  }

  const isTrial = sub.status === "Trial"

  return (
    <div
      className="bg-ink/40 animate-fade-in fixed inset-0 z-50 grid place-items-center p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-surface-lowest border-outline/60 animate-pop w-full max-w-md overflow-hidden rounded-2xl border"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-outline/50 flex items-center justify-between border-b p-5">
          <h2 className="text-ink text-base font-semibold">
            Cancel {sub.subscriptionPlanName}
            {appName ? ` · ${appName}` : ""}?
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-8 place-items-center rounded-md transition-colors duration-200"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="bg-warning/10 text-ink flex items-start gap-3 rounded-lg p-3 text-sm leading-relaxed">
            <AlertTriangle className="text-warning mt-0.5 size-4 shrink-0" />
            {isTrial ? (
              <span>Your trial ends immediately and access stops right away.</span>
            ) : (
              <span>
                You keep full access until{" "}
                <span className="font-semibold">{fmtDate(sub.endDate)}</span>. After that the
                subscription stops — no further charges. You can resume any time before then.
              </span>
            )}
          </div>

          <label className="text-ink mt-4 mb-1.5 block text-sm font-medium" htmlFor="cancel-reason">
            Tell us why (optional)
          </label>
          <Textarea
            id="cancel-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="What could we have done better?"
            className="border-outline bg-surface-low resize-none"
          />

          {error && <p className="bg-alert/10 text-alert mt-3 rounded-md p-2.5 text-xs">{error}</p>}

          <div className="mt-5 flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Keep subscription
            </Button>
            <Button
              onClick={confirm}
              disabled={busy}
              className="bg-alert border-0 text-white hover:brightness-110"
            >
              {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
              Cancel subscription
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── One subscription row ───────────────────────────────────────────────── */

export function SubscriptionRow({
  sub,
  plan,
  compact = false,
  canManage = false,
  onChanged,
}: {
  sub: OrgSubscription
  plan: Plan | null
  compact?: boolean
  /** Owner/Admin of this organization — gates buying seats. */
  canManage?: boolean
  onChanged: () => void
}) {
  const notifications = useNotifications()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [busy, setBusy] = useState<"renew" | "resume" | null>(null)

  const live = LIVE.includes(sub.status)
  const appName = plan?.applicationName ?? null

  const toggleAutoRenew = async () => {
    if (busy) return
    setBusy("renew")
    const r = await setAutoRenew(sub.id, !sub.autoRenew)
    setBusy(null)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    if (r.message) notifications.success(r.message)
    onChanged()
  }

  const resume = async () => {
    if (busy) return
    setBusy("resume")
    const r = await resumeSubscription(sub.id)
    setBusy(null)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    notifications.success(r.message ?? "Your subscription will continue to renew.")
    onChanged()
  }

  return (
    <div className="border-outline/60 bg-surface-lowest rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-ink truncate text-sm font-semibold">
              {appName ? `${appName} — ` : ""}
              {sub.subscriptionPlanName}
            </h4>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                STATUS_STYLE[sub.status],
              )}
            >
              {STATUS_LABEL[sub.status]}
            </span>
            {sub.cancelAtPeriodEnd && (
              <span className="bg-alert/10 text-alert rounded-full px-2 py-0.5 text-[10px] font-semibold">
                Cancels {fmtDate(sub.endDate)}
              </span>
            )}
          </div>
          <p className="text-ink-muted mt-1 flex items-center gap-1.5 text-xs">
            <Calendar className="size-3.5" />
            {fmtDate(sub.startDate)} → {fmtDate(sub.endDate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Auto-renewal switch — disabled once a cancellation is scheduled
              (the cancellation always wins) or the subscription is closed. */}
          <div
            className={cn(
              "flex items-center gap-2",
              (!live || sub.cancelAtPeriodEnd) && "opacity-50",
            )}
            title={
              sub.cancelAtPeriodEnd
                ? "Cancellation is scheduled — resume the subscription to manage renewal."
                : undefined
            }
          >
            <span className="text-ink-muted flex items-center gap-1 text-xs">
              <RefreshCw className="size-3.5" />
              Auto-renew
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={sub.autoRenew}
              aria-label="Auto-renewal"
              disabled={!live || sub.cancelAtPeriodEnd || busy === "renew"}
              onClick={toggleAutoRenew}
              className={cn(
                "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 disabled:cursor-not-allowed",
                sub.autoRenew ? "gradient-primary" : "bg-surface-high",
              )}
            >
              {busy === "renew" ? (
                <Loader2 className="text-ink-muted mx-auto size-3 animate-spin" />
              ) : (
                <span
                  className={cn(
                    "inline-block size-4 rounded-full bg-white transition-transform duration-200",
                    sub.autoRenew ? "translate-x-[18px]" : "translate-x-0.5",
                  )}
                />
              )}
            </button>
          </div>

          {live &&
            (sub.cancelAtPeriodEnd ? (
              <Button size="sm" variant="outline" onClick={resume} disabled={busy === "resume"}>
                {busy === "resume" && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
                Resume
              </Button>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setCancelOpen(true)}
                className="text-alert hover:bg-alert/10 hover:text-alert"
              >
                Cancel
              </Button>
            ))}
        </div>
      </div>

      {/* Seats are adjustable only by an Owner/Admin, and only while the subscription
          is live and not on its way out — buying seats onto a subscription that ends
          this period would charge for access about to be withdrawn. */}
      {canManage && plan && isPerSeat(plan) && live && !sub.cancelAtPeriodEnd && (
        <SeatControl sub={sub} plan={plan} onChanged={onChanged} />
      )}

      {!compact && sub.cancelAtPeriodEnd && (
        <p className="text-ink-muted mt-3 text-xs leading-relaxed">
          Access continues until {fmtDate(sub.endDate)}, then this subscription ends. Changed your
          mind? Resume it any time before then.
        </p>
      )}

      {cancelOpen && (
        <CancelDialog
          sub={sub}
          appName={appName}
          onClose={() => setCancelOpen(false)}
          onCancelled={(msg) => {
            setCancelOpen(false)
            notifications.success(msg)
            onChanged()
          }}
        />
      )}
    </div>
  )
}

/* ── The manager (grouped by organization) ──────────────────────────────── */

export function SubscriptionManager({ compact = false }: { compact?: boolean }) {
  const { groups, planApp, reload } = useMySubscriptions()

  const nonEmpty = useMemo(
    () => (groups ?? []).filter((g) => g.subs.length > 0),
    [groups],
  )

  if (groups === null) {
    return (
      <div className="animate-fade-in space-y-4">
        {[0, 1].map((i) => (
          <div key={i} className="border-outline/70 bg-surface-lowest rounded-xl border p-4">
            <Skeleton className="h-4 w-52" />
            <Skeleton className="mt-3 h-3 w-72" />
          </div>
        ))}
      </div>
    )
  }

  if (nonEmpty.length === 0) {
    return (
      <div className="border-outline/70 bg-surface-lowest rounded-xl border p-10 text-center">
        <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full">
          <Package className="h-6 w-6" />
        </div>
        <h3 className="font-display text-ink mb-2 text-lg font-medium">No subscriptions yet</h3>
        <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
          When you subscribe to an application it shows up here, where you can manage renewal
          and cancellation.
        </p>
        <Button asChild className="btn-siba-primary border-0">
          <Link href="/apps/store">Browse the App Store</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className={cn("space-y-8", compact && "space-y-5")}>
      {nonEmpty.map(({ org, subs, myRole }) => (
        <section key={org.organizationId}>
          <div className="mb-3 flex items-center gap-2">
            {org.type === "Personal" ? (
              <User className="text-link size-4" />
            ) : (
              <Building className="text-link size-4" />
            )}
            <h3 className="font-display text-ink text-base font-semibold">
              {org.organizationName}
            </h3>
            {org.type === "Personal" && (
              <span className="text-ink-muted bg-surface-high rounded-md px-1.5 py-0.5 text-[10px] font-medium">
                Personal
              </span>
            )}
          </div>
          <div className="space-y-3">
            {subs.map((sub) => (
              <SubscriptionRow
                key={sub.id}
                sub={sub}
                plan={planApp.get(sub.subscriptionPlanId) ?? null}
                compact={compact}
                canManage={myRole === "Owner" || myRole === "Admin"}
                onChanged={() => void reload()}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
