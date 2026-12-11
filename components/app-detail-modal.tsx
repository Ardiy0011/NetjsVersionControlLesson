"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react"
import { storage } from "@sibaui/core"

import { AppMetricsModal } from "@/components/app-metrics-modal"
import { AudienceBadge } from "@/components/app-card"
import { PaymentModal } from "@/components/payment-modal"
import { NotifyNote, SupportReference } from "@/components/provisioning-status"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getIcon } from "@/utils/icons"
import { AppWindow } from "lucide-react"
import { cn } from "@/lib/utils"
import { BILLING_CYCLE_PER, fetchPlansForApp, money, type Plan } from "@/lib/plans"
import { getUserAudience } from "@/lib/subscriptions"
import { requestRenewalInvoice } from "@/lib/payments"
import {
  emptyAppSubscriptionState,
  fetchAppSubscriptionState,
  phaseBadge,
  phaseExplanation,
  RENEWAL_PHASES,
  type AppSubscriptionState,
} from "@/lib/app-subscription-state"
import { launchApp, type AppCard } from "@/lib/apps"
import { saveSubscribeIntent } from "@/lib/subscribe-intent"
import { cardProvisioningState, PROVISIONING_COPY, useOrgProvisioning } from "@/lib/provisioning"
import type { UserOrganization } from "@/types/organization"

function bigIcon(app: AppCard) {
  // The header square is the app's LOGO slot — prefer the small icon asset,
  // fall back to the cover image, then the icon-key glyph.
  const img = app.iconUrl ?? app.imageUrl
  if (img) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={img} alt="" className="h-full w-full object-cover" />
  }
  if (app.icon) {
    const I = getIcon(app.icon)
    if (I) return <I size={30} className="text-white/85" />
  }
  return <AppWindow className="size-7 text-white/85" />
}

/**
 * App detail modal — a large, rounded, solid-white card with the app's details.
 *
 * EVERY user may open it and read everything — details are never gated. The
 * gate lives on the Subscribe click alone: if the app is organization-only and
 * the user has no registered organization, we save their purchase intent and
 * take them through organization registration; the congrats page then routes
 * them back here to finish the purchase.
 *
 * The call-to-action is only ever "Open app" once BOTH facts hold: the
 * organization's subscription is live (not merely created), and the tenant has
 * been provisioned. Until each is known the button is a skeleton — an affordance
 * that lands on nothing is worse than one that hasn't arrived yet.
 *
 * When the subscription ISN'T live, the button says which of the two unpaid
 * situations this is. A first purchase awaiting payment and a lapsed term
 * awaiting renewal used to be one branch here, so a customer whose year had run
 * out was shown "Your payment hasn't come through — the subscription was created
 * but hasn't been paid for", which reads as their original purchase having
 * silently failed. `lib/app-subscription-state` separates them; this reads its
 * answer and never re-derives one of its own.
 */
export function AppDetailModal({
  app,
  onClose,
  onChanged,
}: {
  app: AppCard | null
  onClose: () => void
  /** Fired after a renewal is paid here, so the caller can refresh its grid. */
  onChanged?: () => void
}) {
  const router = useRouter()
  const [plans, setPlans] = useState<Plan[] | null>(null)
  /** Org-only app + individual user → Subscribe detours through org onboarding. */
  const [needsOrg, setNeedsOrg] = useState(false)
  /** null until we know — never assume "not subscribed" or "subscribed". */
  const [sub, setSub] = useState<AppSubscriptionState | null>(null)
  const [launching, setLaunching] = useState(false)
  const [launchError, setLaunchError] = useState<string | null>(null)
  const [preparingRenewal, setPreparingRenewal] = useState(false)
  const [orgId, setOrgId] = useState<string | null>(null)
  /** The metrics panel stacks over this modal rather than replacing it. */
  const [showMetrics, setShowMetrics] = useState(false)
  /** Renewal is settled in place — a paid renewal shouldn't cost a page hop. */
  const [renewing, setRenewing] = useState(false)

  const phase = sub?.phase ?? null
  /**
   * "May they open it" — not "is the billing tidy". A renewal falls due a week
   * before the term ends, so an app can need renewing and still be perfectly
   * openable; `usable` is the service's own IsActive() rule, mirrored.
   */
  const live = phase === "live" || sub?.usable === true
  const needsRenewal = phase !== null && RENEWAL_PHASES.includes(phase)
  /** Renewal owed AND access already withdrawn — the only blocking case. */
  const renewalBlocks = needsRenewal && !sub?.usable

  // Entitlement says the org may use it; this says whether it exists yet. Only
  // the second one may enable a launch, and only once it has actually answered:
  // an empty map means "no rows read", not "nothing to provision".
  const { map: provisioningMap, loading: provisioningLoading } = useOrgProvisioning(
    live ? orgId : null,
  )
  const provisioning = app ? cardProvisioningState(provisioningMap, app.id) : "READY"
  const provisioningInfo = app ? provisioningMap[app.id] : undefined
  /** Everything the call-to-action depends on has answered. */
  const settled = plans !== null && sub !== null && !(live && provisioningLoading)

  const loadState = useCallback(async (appId: string, organizationId: string | null) => {
    setSub(
      organizationId
        ? await fetchAppSubscriptionState(organizationId, appId)
        : emptyAppSubscriptionState(appId),
    )
  }, [])

  useEffect(() => {
    if (!app) return
    setPlans(null)
    setNeedsOrg(false)
    setSub(null)
    setLaunching(false)
    setLaunchError(null)
    setShowMetrics(false)
    setRenewing(false)
    const org = storage.getJsonSession("ouid") as UserOrganization | null
    setOrgId(org?.organizationId ?? null)
    void (async () => {
      const [pl, aud] = await Promise.all([
        fetchPlansForApp(app.id),
        getUserAudience(),
        loadState(app.id, org?.organizationId ?? null),
      ])
      setPlans(pl)
      setNeedsOrg(app.audience === "Organization" && aud === "Individual")
    })()
  }, [app, loadState])

  useEffect(() => {
    // Stand down while a panel is stacked over this one: they all listen on
    // window, so without this one Escape would close the panel AND the modal
    // underneath it, and the customer would land back on the grid instead of the
    // app — mid-checkout, in the renewal case.
    if (!app || showMetrics || renewing) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [app, onClose, showMetrics, renewing])

  if (!app) return null

  const paid = plans?.filter((p) => p.price > 0) ?? []
  const fromPaid = paid.length ? paid.reduce((m, p) => (p.price < m.price ? p : m)) : null
  const badge = sub ? phaseBadge(sub) : null
  const explanation = sub ? phaseExplanation(sub, app.title) : null

  const subscribe = () => {
    // The ONLY gate: an organization-only app needs a registered organization.
    // Save what they were buying, then walk them through onboarding — the
    // congrats page routes them back to complete this exact purchase.
    if (needsOrg) {
      saveSubscribeIntent({ appId: app.id, appTitle: app.title })
      onClose()
      router.push("/apps/register-organization?intent=subscribe")
      return
    }
    onClose()
    router.push(`/apps/subscribe/${app.id}`)
  }

  /**
   * Renewal always settles THIS subscription's renewal invoice right here. When
   * none is open yet (paid late, or the renewal job never reached it) the
   * service raises one first. Never the subscribe flow: that would start a
   * SECOND subscription alongside the one they already hold. Billing is only a
   * fallback for the rare state with no subscription row to renew.
   */
  const renew = async () => {
    if (preparingRenewal) return
    if (sub?.openInvoice) {
      setRenewing(true)
      return
    }
    if (!sub?.subscription) {
      onClose()
      router.push("/apps/invoices")
      return
    }
    setPreparingRenewal(true)
    setLaunchError(null)
    const { invoice, error } = await requestRenewalInvoice(sub.subscription.id)
    setPreparingRenewal(false)
    if (!invoice) {
      setLaunchError(error ?? "We couldn't prepare the renewal invoice.")
      return
    }
    setSub((s) => (s ? { ...s, openInvoice: invoice } : s))
    setRenewing(true)
  }

  const open = async () => {
    if (launching) return
    setLaunching(true)
    setLaunchError(null)
    const err = await launchApp(app.id)
    setLaunching(false)
    if (err) setLaunchError(err)
  }

  return (
    <>
    <div
      className="bg-ink/40 animate-fade-in fixed inset-0 z-50 grid place-items-center p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-surface-lowest border-outline/60 animate-pop w-full max-w-3xl overflow-hidden rounded-2xl border shadow-[0_28px_80px_-28px_rgba(15,23,35,0.55)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — icon + name + CTA (the call to action lives here). */}
        <div className="border-outline/50 flex items-center gap-4 border-b p-5">
          <div className="media-placeholder grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl">
            {bigIcon(app)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-ink truncate text-lg font-semibold">{app.title}</h2>
            <div className="mt-1.5 flex items-center gap-2">
              <AudienceBadge audience={app.audience} />
              {/* One badge, worded by phase — "Renewal required" and "Expired"
                  are as different from "Awaiting payment" as they are from
                  "Subscribed", and the customer's next move depends on which. */}
              {badge && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${badge.tone}`}
                >
                  {badge.label}
                </span>
              )}
            </div>
          </div>

          {/* Metrics.
              ── TEMPORARY: shown for EVERY app so the panel can be reviewed. ──
              The real gate is `settled && live` — an app they own and that is
              running. `live` rather than "has ever paid" because a pending
              subscription has no provisioned workspace behind it, so the panel
              would have nothing to be about. Restore that condition when the
              endpoint lands (same commit as METRICS_PREVIEW_MODE = false).

              Sits before the primary action, secondary styling, and keeps its
              icon on small screens where the label would push the CTA off. */}
          <Button
            onClick={() => setShowMetrics(true)}
            size="lg"
            variant="outline"
            className="flex shrink-0 items-center gap-1.5"
            title={`Usage and state for ${app.title}`}
          >
            <Activity className="size-4" />
            <span className="hidden sm:inline">Metrics</span>
          </Button>

          {!settled ? (
            <Skeleton className="h-11 w-32 shrink-0 rounded-md" />
          ) : renewalBlocks ? (
            // A term that ran out AND lapsed. NOT "Subscribe" (that would open a
            // second subscription beside the one they hold) and NOT "Complete
            // payment" (which describes a purchase that never landed). Renewal is
            // its own action and gets its own word.
            <Button
              onClick={renew}
              disabled={preparingRenewal}
              aria-busy={preparingRenewal}
              size="lg"
              className="btn-siba-primary flex shrink-0 items-center gap-1.5 border-0"
            >
              <RefreshCw className={cn("size-4", preparingRenewal && "animate-spin")} />
              {preparingRenewal ? "Preparing…" : "Renew now"}
            </Button>
          ) : needsRenewal && provisioning === "READY" ? (
            // Renewal owed, but the term has NOT run out — they can still work.
            // Both actions are offered, with opening the app as the primary one:
            // that is what they came here to do, and taking it away over a bill
            // that is not yet overdue is the whole bug this pairing fixes.
            <div className="flex shrink-0 items-center gap-2">
              <Button
                onClick={renew}
                disabled={preparingRenewal}
                aria-busy={preparingRenewal}
                size="lg"
                variant="outline"
                className="border-warning/50 text-warning hover:bg-warning/10 flex items-center gap-1.5"
              >
                <RefreshCw className="size-4" />
                Renew
              </Button>
              <Button
                onClick={open}
                disabled={launching}
                size="lg"
                className="btn-siba-primary flex items-center gap-1.5 border-0"
              >
                {launching ? <Loader2 className="size-4 animate-spin" /> : <ExternalLink className="size-4" />}
                Open app
              </Button>
            </div>
          ) : phase === "pending" ? (
            // Bought but never activated. Opening it is impossible and buying it
            // again would just make a second unpaid subscription — the only move
            // that helps is finishing the payment.
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-warning/50 text-warning hover:bg-warning/10 flex shrink-0 items-center gap-1.5"
            >
              <Link href="/apps/invoices">
                <Clock className="size-4" />
                Complete payment
              </Link>
            </Button>
          ) : live && provisioning === "PROVISIONING" ? (
            // Subscribed, but the tenant is still being built — the button says
            // what is true instead of opening onto nothing.
            <Button
              disabled
              size="lg"
              variant="outline"
              className="flex shrink-0 items-center gap-1.5"
              title="Available once setup finishes"
            >
              <Loader2 className="size-4 animate-spin" />
              {PROVISIONING_COPY.short}
            </Button>
          ) : live && provisioning === "FAILED" ? (
            <Button
              disabled
              size="lg"
              variant="outline"
              className="border-alert/40 text-alert flex shrink-0 items-center gap-1.5"
            >
              <AlertTriangle className="size-4" />
              Setup failed
            </Button>
          ) : live ? (
            <Button
              onClick={open}
              disabled={launching}
              size="lg"
              className="btn-siba-primary flex shrink-0 items-center gap-1.5 border-0"
            >
              {launching ? <Loader2 className="size-4 animate-spin" /> : <ExternalLink className="size-4" />}
              Open app
            </Button>
          ) : (
            <Button
              onClick={subscribe}
              size="lg"
              className="btn-siba-primary flex shrink-0 items-center gap-1.5 border-0"
            >
              Subscribe
              <ArrowRight className="size-4" />
            </Button>
          )}

          <button
            onClick={onClose}
            aria-label="Close"
            className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-9 shrink-0 place-items-center rounded-md transition-colors duration-200"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Body — details (concise, no scroll). */}
        <div className="p-6">
          <p className="text-ink/90 text-[0.95rem] leading-relaxed">
            {app.description || "No description available for this application."}
          </p>

          {launchError && (
            <p className="bg-alert/10 text-alert mt-4 rounded-md p-3 text-sm">{launchError}</p>
          )}

          {/* Why the application won't open, and why My Apps shows it greyed —
              said where the customer is looking for the Open button. The wording
              comes from the phase, so an expired term is never described as a
              purchase that failed to go through. */}
          {explanation && (
            <div className="border-warning/40 bg-warning/5 mt-4 rounded-lg border p-4">
              <p className="text-ink text-sm font-medium">{explanation.title}</p>
              <p className="text-ink-muted mt-0.5 text-xs leading-relaxed">{explanation.body}</p>
              {/* The bill this resolves, named. A renewal invoice sitting in
                  Billing looks identical to a first one until it is labelled. */}
              {sub?.openInvoice && (
                <p className="text-ink-muted mt-2 text-xs">
                  {needsRenewal ? "Renewal invoice" : "Invoice"}{" "}
                  <span className="text-ink font-medium">
                    {money(sub.openInvoice.amount, sub.openInvoice.currency)}
                  </span>{" "}
                  ·{" "}
                  <Link href="/apps/invoices" className="text-link underline underline-offset-2">
                    view in Billing
                  </Link>
                </p>
              )}
            </div>
          )}

          {/* The setup wait. Never the raw failureReason — that is operator text. */}
          {live && provisioning === "PROVISIONING" && (
            <div className="border-outline/70 bg-surface-low mt-4 rounded-lg border p-4">
              <p className="text-ink text-sm font-medium">{PROVISIONING_COPY.title}</p>
              <p className="text-ink-muted mt-0.5 text-xs leading-relaxed">
                {app.title} gets its own dedicated workspace, which takes a few minutes to build.
                This opens by itself once it&apos;s ready.
              </p>
              <NotifyNote email={provisioningInfo?.notificationEmail ?? null} className="mt-2" />
            </div>
          )}

          {live && provisioning === "FAILED" && (
            <div className="border-alert/40 bg-alert/5 mt-4 rounded-lg border p-4">
              <p className="text-ink text-sm font-medium">Setup didn&apos;t finish</p>
              <p className="text-ink-muted mt-0.5 mb-3 text-xs leading-relaxed">
                {PROVISIONING_COPY.failed}
              </p>
              {provisioningInfo?.id && <SupportReference id={provisioningInfo.id} />}
            </div>
          )}

          {/* Plans preview */}
          <div className="border-outline/50 mt-6 border-t pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-ink text-xs font-semibold tracking-wide uppercase">Plans</h3>
              {fromPaid && (
                <span className="text-ink-muted text-sm">
                  from{" "}
                  <span className="text-ink font-semibold">
                    {money(fromPaid.price, fromPaid.currencyCode)}
                  </span>
                  /{BILLING_CYCLE_PER[fromPaid.billingCycle] ?? "mo"}
                </span>
              )}
            </div>
            {plans === null ? (
              <div className="grid gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="border-outline/70 bg-surface-low rounded-lg border p-4"
                  >
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="mt-2 h-6 w-24" />
                    <Skeleton className="mt-3 h-3 w-full" />
                  </div>
                ))}
              </div>
            ) : plans.length === 0 ? (
              <p className="text-ink-muted py-6 text-sm">No plans available yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {plans.map((p) => (
                  <div
                    key={p.id}
                    className="border-outline/70 bg-surface-low rounded-lg border p-4"
                  >
                    <p className="text-ink text-sm font-medium">{p.name}</p>
                    <p className="font-display text-ink mt-1 text-xl font-bold">
                      {money(p.price, p.currencyCode)}
                      {p.price > 0 && (
                        <span className="text-ink-muted text-xs font-normal">
                          /{BILLING_CYCLE_PER[p.billingCycle] ?? "mo"}
                        </span>
                      )}
                    </p>
                    <p className="text-ink-muted mt-2 text-[11px] leading-relaxed">
                      {p.maxUsers == null ? "Unlimited seats" : `Up to ${p.maxUsers} seats`}
                      {p.trialPeriod > 0 && ` · ${p.trialPeriod}-day trial`}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div
            className={cn(
              "text-ink-muted mt-5 flex items-center gap-1.5 text-xs",
              needsOrg && phase === "none" && "text-link",
            )}
          >
            {needsOrg && phase === "none" ? (
              <>
                <Building2 className="size-3.5" />
                This app is for organizations — when you subscribe, we&apos;ll help you register
                yours first.
              </>
            ) : needsRenewal ? (
              // The reassurance a renewal actually needs, which is not the one a
              // first purchase needs: nothing has been lost while it was paused.
              <>
                <ShieldCheck className="size-3.5" />
                Secure checkout · your workspace and data are kept while a subscription is lapsed.
              </>
            ) : (
              <>
                <ShieldCheck className="size-3.5" />
                Secure checkout · cancel anytime · 14-day trial on paid plans.
              </>
            )}
          </div>
        </div>
      </div>
    </div>

    {/* A SIBLING, not a child. Nested inside the backdrop above, this panel's
        own backdrop click would bubble to that div's onClick and close the app
        modal underneath — you would dismiss two dialogs with one click. */}
    {showMetrics && (
      <AppMetricsModal
        appId={app.id}
        appTitle={app.title}
        organizationId={orgId}
        onClose={() => setShowMetrics(false)}
      />
    )}

    {/* Renewal checkout — a sibling for the same reason the metrics panel is.
        Handing the subscription id over means a confirmed payment moves on to
        the provisioning wait rather than claiming the app is usable. */}
    {renewing && sub?.openInvoice && (
      <PaymentModal
        invoiceId={sub.openInvoice.id}
        amount={sub.openInvoice.amount}
        currency={sub.openInvoice.currency}
        plan={sub.openInvoice.subscriptionPlanName || sub.plan?.name}
        subscriptionId={sub.subscription?.id ?? null}
        appName={app.title}
        onClose={() => {
          setRenewing(false)
          // Re-read rather than assume: the customer may have closed the sheet
          // without paying, and a card that says "renewed" when it wasn't is
          // the worse of the two mistakes.
          void loadState(app.id, orgId)
        }}
        onConfirmed={() => {
          void loadState(app.id, orgId)
          onChanged?.()
        }}
      />
    )}
    </>
  )
}
