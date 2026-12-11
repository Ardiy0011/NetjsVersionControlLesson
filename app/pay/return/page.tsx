"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Check, Clock, Loader2, RefreshCw, ShieldAlert, XCircle } from "lucide-react"

import { PayShell } from "@/components/pay-shell"
import { Button } from "@/components/ui/button"
import { ProvisioningPanel, useProvisioningWatch } from "@/components/provisioning-status"
import { usePaymentPoll } from "@/lib/payments"

interface Stash {
  paymentId?: string
  checkoutId?: string
  invoiceId?: string
}

export default function PayReturnPage() {
  const [checkoutId, setCheckoutId] = useState<string | null>(null)
  const [resolved, setResolved] = useState(false)
  const [stash, setStash] = useState<Stash>({})

  useEffect(() => {
    // Hubtel appends ?checkoutid (lowercase). Fall back to the pre-redirect stash.
    const q = new URLSearchParams(window.location.search)
    let s: Stash = {}
    try {
      s = JSON.parse(sessionStorage.getItem("siba-pay") || "{}")
    } catch {
      /* ignore */
    }
    setStash(s)
    setCheckoutId(q.get("checkoutid") || s.checkoutId || null)
    setResolved(true)
  }, [])

  const { payment, uiState, timedOut } = usePaymentPoll(checkoutId)

  /**
   * Phase two. The payment poll answers "did they pay"; it says nothing about
   * whether the application exists yet, and the platform builds a database per
   * tenant. So on CONFIRMED we keep the customer here and watch provisioning —
   * this is the exact screen where someone would otherwise click through to a
   * broken application.
   */
  const watch = useProvisioningWatch(
    uiState === "CONFIRMED" ? (payment?.organizationSubscriptionId || null) : null,
  )

  // Clear the correlation stash once we reach a terminal state.
  useEffect(() => {
    if (["CONFIRMED", "FAILED", "UNDER_REVIEW"].includes(uiState)) {
      try {
        sessionStorage.removeItem("siba-pay")
      } catch {
        /* ignore */
      }
    }
  }, [uiState])

  const retryInvoiceId = payment?.invoiceId ?? stash.invoiceId

  // No correlation id at all — can't poll; point them at the overview.
  if (resolved && !checkoutId) {
    return (
      <PayShell>
        <div className="glass-card p-8 text-center">
          <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <Clock className="size-6" />
          </div>
          <h1 className="font-display text-ink mb-2 text-lg font-semibold">Check your subscription</h1>
          <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
            We couldn&apos;t read the payment reference from this page. Your subscription overview
            shows the latest status.
          </p>
          <Button asChild className="btn-siba-primary border-0">
            <Link href="/apps/subscriptions">Go to subscriptions</Link>
          </Button>
        </div>
      </PayShell>
    )
  }

  if (uiState === "CONFIRMED") {
    // Nothing to poll (an older payment record with no subscription reference) —
    // confirm the payment and send them to the app list, which does its own
    // per-card readiness check.
    if (!payment?.organizationSubscriptionId) {
      return (
        <PayShell>
          <div className="glass-card p-8 text-center">
            <div className="bg-success/10 text-success mx-auto mb-4 grid size-14 place-items-center rounded-full">
              <Check className="size-7" />
            </div>
            <h1 className="font-display text-ink mb-2 text-xl font-semibold">Payment confirmed</h1>
            <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
              {payment?.subscriptionPlanName
                ? `Your ${payment.subscriptionPlanName} subscription is now active.`
                : "Your subscription is now active."}
            </p>
            <div className="flex justify-center gap-2">
              <Button asChild variant="outline">
                <Link href="/apps/subscriptions">View subscriptions</Link>
              </Button>
              <Button asChild className="btn-siba-primary border-0">
                <Link href="/apps">Go to My Apps</Link>
              </Button>
            </div>
          </div>
        </PayShell>
      )
    }

    return (
      <PayShell>
        <div className="glass-card p-8">
          <p className="text-success bg-success/10 mx-auto mb-6 flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
            <Check className="size-3.5" />
            Payment confirmed
            {payment?.subscriptionPlanName ? ` · ${payment.subscriptionPlanName}` : ""}
          </p>
          <ProvisioningPanel watch={watch} />
        </div>
      </PayShell>
    )
  }

  if (uiState === "FAILED") {
    return (
      <PayShell>
        <div className="glass-card p-8 text-center">
          <div className="bg-alert/10 text-alert mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <XCircle className="size-7" />
          </div>
          <h1 className="font-display text-ink mb-2 text-lg font-semibold">Payment didn&apos;t go through</h1>
          <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
            The payment failed or was declined. You haven&apos;t been charged — you can try again.
          </p>
          <div className="flex justify-center gap-2">
            {retryInvoiceId && (
              <Button asChild className="btn-siba-primary border-0">
                <Link href={`/pay/${retryInvoiceId}`}>
                  <RefreshCw className="mr-2 size-4" />
                  Try again
                </Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link href="/apps/subscriptions">Back to subscriptions</Link>
            </Button>
          </div>
        </div>
      </PayShell>
    )
  }

  if (uiState === "UNDER_REVIEW") {
    return (
      <PayShell>
        <div className="glass-card p-8 text-center">
          <div className="bg-warning/10 text-warning mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <ShieldAlert className="size-7" />
          </div>
          <h1 className="font-display text-ink mb-2 text-lg font-semibold">We&apos;re reviewing your payment</h1>
          <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
            Your payment needs a quick review. We&apos;ll activate your subscription as soon as it
            clears — no action needed. Contact support if you don&apos;t hear back shortly.
          </p>
          <Button asChild className="btn-siba-primary border-0">
            <Link href="/apps/subscriptions">Back to subscriptions</Link>
          </Button>
        </div>
      </PayShell>
    )
  }

  // PROCESSING (with a softer "being confirmed" copy once we time out).
  return (
    <PayShell>
      <div className="glass-card p-8 text-center">
        <div className="bg-link/10 text-link mx-auto mb-4 grid size-14 place-items-center rounded-full">
          {timedOut ? <Clock className="size-7" /> : <Loader2 className="size-7 animate-spin" />}
        </div>
        <h1 className="font-display text-ink mb-2 text-lg font-semibold">
          {timedOut ? "Payment is being confirmed" : "Confirming your payment…"}
        </h1>
        <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
          {timedOut
            ? "Mobile-money confirmations can take a moment. Your subscription will activate on its own once it's verified — you can safely leave this page."
            : "We're verifying your payment with the provider. This usually takes a few seconds."}
        </p>
        {timedOut && (
          <Button asChild className="btn-siba-primary border-0">
            <Link href="/apps/subscriptions">Go to subscriptions</Link>
          </Button>
        )}
      </div>
    </PayShell>
  )
}
