"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"
import { Building2, Check, Loader2, RefreshCw, ShieldCheck, Sparkles, Star } from "lucide-react"
import { storage } from "@sibaui/core"

import { SectionHeader } from "@/components/section-header"
import { AudienceBadge } from "@/components/app-card"
import { PaymentModal } from "@/components/payment-modal"
import { ProvisioningPanel, useProvisioningWatch } from "@/components/provisioning-status"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  BILLING_CYCLE_NAME,
  BILLING_CYCLE_PER,
  clampSeats,
  defaultSeats,
  isPerSeat,
  money,
  planTotal,
  type Plan,
} from "@/lib/plans"
import { createSubscription, payInvoice } from "@/lib/subscriptions"
import { useNotifications } from "@/config/hooks/notification.hooks"
import type { AppAudience } from "@/lib/apps"
import type { UserOrganization } from "@/types/organization"

type Step = "plans" | "finalizing" | "done"

interface SubscriptionFlowProps {
  /** The plan tiers to choose from (real, from the subscription service). */
  plans: Plan[]
  /** Optional deep-link: a plan id to highlight as recommended. */
  initialPlanId?: string
  /** Plans-step header title / subtitle. */
  title: string
  subtitle: string
  /** Header action shown on the plans step (e.g. a Back-to-Store button). */
  headerAction?: ReactNode
  /** When set, an audience badge shows on the plans step + a matching footnote. */
  audience?: AppAudience
  /** What's being subscribed to — used in the confirmation copy. */
  contextLabel?: string
}

/** Plan highlights derived from the real plan (no marketing-copy field exists). */
function highlights(p: Plan): string[] {
  const h: string[] = []

  // The seat line reads from a different field per pricing model: a per-seat plan
  // is bounded by maxSeats (maxUsers is meaningless on it), a flat-rate one by
  // maxUsers. Both may be uncapped.
  if (isPerSeat(p)) {
    h.push(p.maxSeats == null ? "Add as many seats as you need" : `Up to ${p.maxSeats} seats`)
  } else {
    h.push(
      p.maxUsers == null ? "Unlimited seats" : `Up to ${p.maxUsers} seat${p.maxUsers > 1 ? "s" : ""}`,
    )
  }

  if (p.trialPeriod > 0) h.push(`${p.trialPeriod}-day free trial`)
  h.push(`Billed ${BILLING_CYCLE_NAME[p.billingCycle] ?? "monthly"}`)
  return h
}

/**
 * The subscribe experience — pricing cards → confirmation. Choosing a PAID plan
 * creates the subscription and hands off to the hosted-checkout pay page
 * (`/pay/[invoiceId]` → Hubtel); a FREE plan is created and activated straight
 * away. The UI never marks a paid subscription active itself — that's the pay
 * flow + backend verification.
 */
export function SubscriptionFlow({
  plans,
  initialPlanId,
  title,
  subtitle,
  headerAction,
  audience,
  contextLabel,
}: SubscriptionFlowProps) {
  const notifications = useNotifications()
  const [step, setStep] = useState<Step>("plans")
  const [plan, setPlan] = useState<Plan | null>(null)
  // Auto-renewal is ON by default (industry standard); the subscriber can opt
  // out here, and can change it any time from Billing / Subscriptions.
  const [autoRenew, setAutoRenew] = useState(true)
  // The new subscription. Kept because a subscription is not a usable
  // application: it is the key the provisioning wait polls on.
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null)
  const [payModal, setPayModal] = useState<{
    invoiceId: string
    amount: number
    plan: string
    currency: string
  } | null>(null)

  // Free plans and trials provision exactly like paid ones — a customer dropped
  // into a non-existent application after starting a trial does not start another.
  // Held back while the checkout modal is up: it runs the same wait on top of this
  // page, and two pollers for one subscription is one too many.
  const watch = useProvisioningWatch(step === "done" && !payModal ? subscriptionId : null)

  // Highlight the deep-linked plan if given, else the middle tier by price.
  const featuredId =
    initialPlanId && plans.some((p) => p.id === initialPlanId)
      ? initialPlanId
      : plans.length >= 3
        ? plans[Math.floor(plans.length / 2)]?.id
        : null

  const per = (p: Plan) => BILLING_CYCLE_PER[p.billingCycle] ?? "mo"

  // Seats chosen per plan card, so switching between tiers with different minimums
  // does not silently carry an invalid count across. Keyed by plan id; a plan
  // without an entry sits at its own minimum.
  const [seatsByPlan, setSeatsByPlan] = useState<Record<string, number>>({})
  const seatsFor = (p: Plan) => seatsByPlan[p.id] ?? defaultSeats(p)
  const setSeats = (p: Plan, next: number) =>
    setSeatsByPlan((s) => ({ ...s, [p.id]: clampSeats(p, next) }))

  const finalize = async (p: Plan) => {
    const org = storage.getJsonSession("ouid") as UserOrganization | null
    if (!org?.organizationId) {
      notifications.error("Select an organization before subscribing.")
      setStep("plans")
      return
    }
    const seats = seatsFor(p)
    const total = planTotal(p, seats)

    const created = await createSubscription({
      organizationId: org.organizationId,
      organizationName: org.organizationName || "My organization",
      planId: p.id,
      billingCycle: p.billingCycle,
      autoRenew,
      seatQuantity: isPerSeat(p) ? seats : undefined,
    })
    if ("error" in created) {
      notifications.error(created.error)
      setStep("plans")
      return
    }
    setSubscriptionId(created.subscriptionId || null)

    // Zero-cost is decided on the TOTAL, not the unit price: a free per-seat tier
    // is priced at zero per seat, so `total` is the only figure that is right for
    // both models.
    if (total === 0) {
      // Free plan → activate immediately (no gateway payment).
      if (created.invoiceId) await payInvoice(created.invoiceId, `free-${Date.now()}`)
      setStep("done")
      return
    }

    // Paid plan → open the in-app checkout modal (no full-page redirect).
    if (created.invoiceId) {
      setPayModal({
        invoiceId: created.invoiceId,
        amount: total,
        plan: p.name,
        currency: p.currencyCode,
      })
      setStep("plans")
    } else {
      notifications.error("Subscription created, but we couldn't find its invoice to pay.")
      setStep("plans")
    }
  }

  const choose = (p: Plan) => {
    setPlan(p)
    setStep("finalizing")
    void finalize(p)
  }

  return (
    <>
      {step === "plans" && (
        <SectionHeader title={title} subtitle={subtitle} actions={headerAction} />
      )}

      {/* ── Step 1: pricing cards ─────────────────────────────────────────── */}
      {step === "plans" && (
        <div className="animate-fadeInUp">
          {audience && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <AudienceBadge audience={audience} />
            </div>
          )}

          {plans.length === 0 ? (
            <div className="border-outline/70 bg-surface-lowest rounded-xl border p-10 text-center">
              <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid size-14 place-items-center rounded-full">
                <Sparkles className="size-6" />
              </div>
              <h3 className="font-display text-ink mb-2 text-lg font-medium">No plans yet</h3>
              <p className="text-ink-muted mx-auto max-w-md text-sm">
                This application doesn&apos;t have any subscription plans available right now.
              </p>
            </div>
          ) : (
            <div
              className={cn(
                "grid items-start gap-6",
                plans.length >= 4 ? "sm:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3",
              )}
            >
              {plans.map((p) => {
                const featured = p.id === featuredId
                return (
                  <div
                    key={p.id}
                    className={cn(
                      "bg-surface-lowest relative flex flex-col rounded-xl border p-6 transition-shadow duration-200",
                      featured
                        ? "border-primary ring-primary/15 shadow-[0_16px_40px_-24px_rgba(15,23,35,0.4)] ring-1"
                        : "border-outline/70",
                    )}
                  >
                    {featured && (
                      <span className="gradient-primary absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white">
                        <Star className="size-3" />
                        Most popular
                      </span>
                    )}

                    <h3 className="text-ink text-base font-semibold">{p.name}</h3>
                    {p.description && (
                      <p className="text-ink-muted mt-1 line-clamp-2 text-xs">{p.description}</p>
                    )}

                    <div className="mt-5 flex items-baseline gap-1.5">
                      <span className="font-display text-ink text-4xl font-bold tracking-tight">
                        {money(p.price, p.currencyCode)}
                      </span>
                      {p.price > 0 && (
                        <span className="text-ink-muted text-sm">
                          {isPerSeat(p) ? `/seat/${per(p)}` : `/${per(p)}`}
                        </span>
                      )}
                    </div>

                    {isPerSeat(p) && (
                      <div className="border-outline/60 bg-surface-low mt-4 rounded-lg border p-3">
                        <div className="flex items-center justify-between gap-3">
                          <label
                            htmlFor={`seats-${p.id}`}
                            className="text-ink text-sm font-medium"
                          >
                            Seats
                          </label>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="size-8"
                              aria-label="Remove a seat"
                              disabled={seatsFor(p) <= Math.max(1, p.minSeats)}
                              onClick={() => setSeats(p, seatsFor(p) - 1)}
                            >
                              −
                            </Button>
                            <input
                              id={`seats-${p.id}`}
                              type="number"
                              inputMode="numeric"
                              className="border-outline/70 bg-surface-lowest text-ink w-16 rounded-md border px-2 py-1 text-center text-sm"
                              value={seatsFor(p)}
                              min={Math.max(1, p.minSeats)}
                              max={p.maxSeats ?? undefined}
                              // Clamped on change, so a typed 999 on a 50-seat tier
                              // cannot reach checkout and be rejected by the server.
                              onChange={(e) => setSeats(p, Number(e.target.value))}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="size-8"
                              aria-label="Add a seat"
                              disabled={p.maxSeats != null && seatsFor(p) >= p.maxSeats}
                              onClick={() => setSeats(p, seatsFor(p) + 1)}
                            >
                              +
                            </Button>
                          </div>
                        </div>

                        <p className="text-ink-muted mt-2 text-xs">
                          {seatsFor(p)} × {money(p.price, p.currencyCode)} ={" "}
                          <span className="text-ink font-semibold">
                            {money(planTotal(p, seatsFor(p)), p.currencyCode)}
                          </span>{" "}
                          /{per(p)}
                        </p>

                        {p.minSeats > 1 && (
                          <p className="text-ink-muted mt-1 text-xs">
                            Minimum {p.minSeats} seats on this plan.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Every tier's call-to-action carries the same signature
                        gradient — the featured card is already distinguished by
                        its badge and ring, and a plain outline button reads as
                        the lesser choice rather than as a choice. */}
                    <Button
                      onClick={() => choose(p)}
                      className="btn-siba-primary mt-5 w-full border-0"
                    >
                      {planTotal(p, seatsFor(p)) === 0 ? "Get started" : "Choose plan"}
                    </Button>

                    <div className="border-outline/50 my-6 border-t" />

                    <ul className="space-y-3">
                      {highlights(p).map((f) => (
                        <li key={f} className="text-ink flex items-start gap-2.5 text-sm">
                          <Check className="text-success mt-0.5 size-4 shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          )}

          {plans.length > 0 && (
            <>
              {/* Auto-renewal preference — ON by default, opt-out here; also
                  changeable later from Billing / Subscriptions. */}
              <div className="border-outline/70 bg-surface-lowest mx-auto mt-8 flex max-w-xl items-center justify-between gap-4 rounded-xl border p-4">
                <div className="flex items-start gap-3">
                  <span className="bg-surface-high text-link mt-0.5 grid size-8 shrink-0 place-items-center rounded-md">
                    <RefreshCw className="size-4" />
                  </span>
                  <div>
                    <p className="text-ink text-sm font-medium">Auto-renewal</p>
                    <p className="text-ink-muted text-xs leading-relaxed">
                      {autoRenew
                        ? "Your subscription renews automatically each period. Turn it off any time from Billing."
                        : "Your subscription will run until the end of the period, then stop unless you renew it."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoRenew}
                  aria-label="Auto-renewal"
                  onClick={() => setAutoRenew((v) => !v)}
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200",
                    autoRenew ? "gradient-primary" : "bg-surface-high",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block size-4 rounded-full bg-white transition-transform duration-200",
                      autoRenew ? "translate-x-[18px]" : "translate-x-0.5",
                    )}
                  />
                </button>
              </div>

              <p className="text-ink-muted mt-4 flex items-center justify-center gap-1.5 text-xs">
                <ShieldCheck className="size-3.5" />
                Secure checkout · card &amp; mobile money · cancel anytime.
              </p>
            </>
          )}

          {audience === "Organization" && (
            <div className="text-ink-muted mt-4 flex items-center justify-center gap-2 text-xs">
              <Building2 className="size-3.5" />
              This application is designed for organizations.
            </div>
          )}
        </div>
      )}

      {/* ── Transient: creating the subscription ──────────────────────────── */}
      {step === "finalizing" && (
        <div className="animate-fade-in flex flex-col items-center justify-center py-24 text-center">
          <Loader2 className="text-link mb-4 size-8 animate-spin" />
          <p className="text-ink-muted text-sm">
            {plan && planTotal(plan, seatsFor(plan)) > 0
              ? "Taking you to secure checkout…"
              : "Setting up your plan…"}
          </p>
        </div>
      )}

      {/* ── Step 2: done — subscribed, then the setup wait ─────────────────── */}
      {step === "done" && (
        <div className="animate-fadeInUp py-6">
          <div className="flex items-start gap-4">
            <div className="gradient-primary grid size-14 shrink-0 place-items-center rounded-2xl text-white">
              <Check className="size-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-ink text-2xl font-semibold tracking-tight">
                You&apos;re subscribed to {contextLabel ?? plan?.name}
              </h2>
              <p className="text-ink-muted mt-2 max-w-xl text-sm leading-relaxed">
                Your {plan?.name} plan is active.
              </p>

              {plan && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-semibold">
                    {plan.name} plan
                  </span>
                  <span className="bg-success/10 text-success rounded-full px-3 py-1 text-xs font-semibold">
                    Active
                  </span>
                  <span className="bg-surface-high text-ink-muted rounded-full px-3 py-1 text-xs font-semibold">
                    {autoRenew ? "Renews automatically" : "Manual renewal"}
                  </span>
                </div>
              )}

              {/* An active subscription is not yet a usable application — the
                  tenant still has to be built. Say so here rather than sending
                  someone to a card that can't open. */}
              {subscriptionId ? (
                <div className="border-outline/70 bg-surface-lowest mt-6 max-w-xl rounded-xl border p-6">
                  <ProvisioningPanel watch={watch} appName={contextLabel} />
                </div>
              ) : (
                <div className="mt-6 flex flex-wrap gap-2">
                  <Button asChild className="btn-siba-primary border-0">
                    <Link href="/apps">Go to My Apps</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/apps/subscriptions">View subscriptions</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {payModal && (
        <PaymentModal
          invoiceId={payModal.invoiceId}
          amount={payModal.amount}
          currency={payModal.currency}
          plan={payModal.plan}
          subscriptionId={subscriptionId}
          appName={contextLabel}
          onClose={() => setPayModal(null)}
          onConfirmed={() => setStep("done")}
        />
      )}
    </>
  )
}
