"use client"

import { useEffect, useState } from "react"
import {
  Check,
  Clock,
  CreditCard,
  ExternalLink,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ProvisioningPanel, useProvisioningWatch } from "@/components/provisioning-status"
import { payMoney, simulatePayment, startCheckout, usePaymentPoll, type PayUiState } from "@/lib/payments"

interface PaymentModalProps {
  invoiceId: string
  amount?: number
  currency?: string
  plan?: string
  /**
   * The subscription being paid for. When given, a confirmed payment hands over to
   * the provisioning wait instead of declaring the application usable — paying and
   * having a working application are two different events.
   */
  subscriptionId?: string | null
  /** The application being subscribed to, for the waiting copy. */
  appName?: string
  onClose: () => void
  /** Called once the payment is confirmed (subscription active). */
  onConfirmed?: () => void
}

type Step = "pay" | "starting" | "checkout"

/**
 * Payment as an elevated modal over a dark, blurred overlay — the whole hosted-
 * checkout flow lives inside the app (no full-page redirect). It embeds Hubtel in
 * an iframe (with an open-in-new-tab fallback if the provider frame-blocks) and
 * treats the polled backend status as the source of truth — never the iframe.
 */
export function PaymentModal({
  invoiceId,
  amount,
  currency = "GHS",
  plan,
  subscriptionId,
  appName,
  onClose,
  onConfirmed,
}: PaymentModalProps) {
  const [step, setStep] = useState<Step>("pay")
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null)
  const [checkoutId, setCheckoutId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [iframeLoaded, setIframeLoaded] = useState(false)

  const { payment, uiState, timedOut } = usePaymentPoll(step === "checkout" ? checkoutId : null)

  const result: PayUiState | null =
    step === "checkout" && ["CONFIRMED", "FAILED", "UNDER_REVIEW"].includes(uiState) ? uiState : null

  // Phase two. Only starts once the payment is confirmed, so we never poll
  // provisioning for a purchase that hasn't happened.
  const watch = useProvisioningWatch(result === "CONFIRMED" ? (subscriptionId ?? null) : null)

  useEffect(() => {
    if (uiState === "CONFIRMED") onConfirmed?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uiState])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const pay = async () => {
    setStep("starting")
    setError(null)
    setIframeLoaded(false)
    const res = await startCheckout(invoiceId)
    if ("error" in res) {
      setError(res.alreadyPaid ? "This invoice has already been paid." : res.error)
      setStep("pay")
      return
    }
    setCheckoutUrl(res.checkoutUrl)
    setCheckoutId(res.checkoutId)
    setStep("checkout")
  }

  // DEV-ONLY: settle the invoice without the provider, then let the normal poll
  // confirm it (no iframe). Never rendered in a production build (see showFakePay).
  const fakePay = async () => {
    setStep("starting")
    setError(null)
    const res = await simulatePayment(invoiceId)
    if ("error" in res) {
      setError(res.error)
      setStep("pay")
      return
    }
    setCheckoutUrl(null) // no provider frame — the "confirming" branch handles it
    setCheckoutId(res.checkoutId)
    setStep("checkout")
  }
  const showFakePay = process.env.NODE_ENV !== "production"

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex p-[30px]"
      style={{ background: "rgba(8, 15, 33, 0.62)", backdropFilter: "blur(8px)" }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-surface-lowest animate-pop relative flex h-full w-full flex-col overflow-hidden rounded-2xl shadow-[0_40px_100px_-30px_rgba(0,0,0,0.6)]">
        {/* Header */}
        <div className="border-outline/50 flex shrink-0 items-center justify-between border-b px-5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="gradient-primary grid size-7 shrink-0 place-items-center rounded-md text-white">
              <Lock className="size-3.5" />
            </span>
            <span className="text-ink truncate text-sm font-semibold">
              Secure checkout
              {plan && <span className="text-ink-muted font-normal"> · {plan}</span>}
              {amount != null && (
                <span className="text-ink-muted font-normal"> · {payMoney(amount, currency)}</span>
              )}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-8 shrink-0 place-items-center rounded-md transition-colors duration-200"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        {result === "CONFIRMED" && subscriptionId ? (
          // Paid — but the application isn't usable until its tenant exists, so the
          // confirmation hands straight over to the setup wait rather than
          // offering a launch that would land on nothing.
          <div className="flex flex-1 items-center justify-center overflow-y-auto p-6">
            <div className="w-full max-w-md">
              <p className="text-success bg-success/10 mx-auto mb-6 flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                <Check className="size-3.5" />
                Payment confirmed
              </p>
              <ProvisioningPanel watch={watch} appName={appName} onDone={onClose} />
            </div>
          </div>
        ) : result ? (
          <ResultView
            state={result}
            plan={payment?.subscriptionPlanName || plan}
            onClose={onClose}
            onRetry={() => {
              setStep("pay")
              setCheckoutId(null)
            }}
          />
        ) : step === "checkout" && checkoutUrl ? (
          <div className="relative flex-1">
            {/* eslint-disable-next-line jsx-a11y/iframe-has-title */}
            <iframe
              src={checkoutUrl}
              title="Payment checkout"
              className="absolute inset-0 h-full w-full border-0"
              allow="payment"
              onLoad={() => setIframeLoaded(true)}
            />
            {/* Skeleton while the provider's checkout page loads in the frame. */}
            {!iframeLoaded && (
              <div className="bg-surface-lowest absolute inset-0 flex items-center justify-center p-6">
                <div className="w-full max-w-md space-y-4">
                  <Skeleton className="mx-auto h-6 w-44" />
                  <Skeleton className="mx-auto h-3.5 w-60" />
                  <div className="space-y-3 pt-3">
                    <Skeleton className="h-11 w-full rounded-lg" />
                    <Skeleton className="h-11 w-full rounded-lg" />
                    <Skeleton className="h-11 w-2/3 rounded-lg" />
                  </div>
                  <Skeleton className="h-12 w-full rounded-lg" />
                </div>
              </div>
            )}
            {/* Poll status + iframe-block fallback. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4">
              <span className="border-outline/60 bg-surface-lowest/90 text-ink-muted pointer-events-auto flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs shadow-sm backdrop-blur">
                {timedOut ? (
                  <Clock className="size-3.5" />
                ) : (
                  <Loader2 className="text-link size-3.5 animate-spin" />
                )}
                {timedOut ? "Still confirming — this can take a moment." : "Waiting for confirmation…"}
                <a
                  href={checkoutUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-link ml-1 inline-flex items-center gap-1 font-medium hover:underline"
                >
                  Open in new tab
                  <ExternalLink className="size-3" />
                </a>
              </span>
            </div>
          </div>
        ) : step === "checkout" ? (
          // Simulated payment: settled server-side, just waiting for the poll.
          <div className="flex flex-1 items-center justify-center p-6">
            <div className="text-center">
              <Loader2 className="text-link mx-auto mb-3 size-7 animate-spin" />
              <p className="text-ink-muted text-sm">Confirming your payment…</p>
            </div>
          </div>
        ) : (
          // Pay step
          <div className="flex flex-1 items-center justify-center p-6">
            <div className="w-full max-w-sm text-center">
              <div className="gradient-primary mx-auto mb-5 grid size-14 place-items-center rounded-2xl text-white">
                <CreditCard className="size-7" />
              </div>
              <h2 className="font-display text-ink text-xl font-semibold tracking-tight">
                Complete your payment
              </h2>
              {amount != null && (
                <div className="border-outline/60 bg-surface-low mt-5 rounded-lg border p-4 text-left">
                  <div className="text-ink flex items-center justify-between text-sm">
                    <span className="text-ink-muted">{plan || "Subscription"}</span>
                    <span className="font-display text-lg font-bold">
                      {payMoney(amount, currency)}
                    </span>
                  </div>
                </div>
              )}
              {error && <p className="text-alert mt-4 text-sm">{error}</p>}
              <Button
                onClick={pay}
                disabled={step === "starting"}
                size="lg"
                className="btn-siba-primary mt-6 w-full border-0"
              >
                {step === "starting" ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Starting secure checkout…
                  </>
                ) : (
                  <>
                    <Lock className="mr-2 size-4" />
                    Pay {amount != null ? payMoney(amount, currency) : "now"}
                  </>
                )}
              </Button>
              <p className="text-ink-muted mt-4 flex items-center justify-center gap-1.5 text-xs">
                <ShieldCheck className="size-3.5" />
                Card &amp; mobile money · secured by the payment provider.
              </p>

              {showFakePay && (
                <div className="border-outline/60 mt-6 border-t border-dashed pt-4">
                  <Button
                    onClick={fakePay}
                    disabled={step === "starting"}
                    variant="outline"
                    size="sm"
                    className="border-warning/50 text-warning hover:bg-warning/10 w-full"
                  >
                    Simulate payment (dev — skips Hubtel)
                  </Button>
                  <p className="text-ink-muted mt-2 text-[11px]">
                    Local testing only. Marks this invoice paid without a real charge.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ResultView({
  state,
  plan,
  onClose,
  onRetry,
}: {
  state: PayUiState
  plan?: string
  onClose: () => void
  onRetry: () => void
}) {
  const config = {
    CONFIRMED: {
      Icon: Check,
      tone: "bg-success/10 text-success",
      title: "Payment confirmed",
      body: plan ? `Your ${plan} subscription is now active.` : "Your subscription is now active.",
    },
    FAILED: {
      Icon: XCircle,
      tone: "bg-alert/10 text-alert",
      title: "Payment didn't go through",
      body: "The payment failed or was declined. You haven't been charged — you can try again.",
    },
    UNDER_REVIEW: {
      Icon: ShieldAlert,
      tone: "bg-warning/10 text-warning",
      title: "We're reviewing your payment",
      body: "Your payment needs a quick review; we'll activate your subscription as soon as it clears.",
    },
  }[state as "CONFIRMED" | "FAILED" | "UNDER_REVIEW"]

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm text-center">
        <div className={`mx-auto mb-4 grid size-14 place-items-center rounded-full ${config.tone}`}>
          <config.Icon className="size-7" />
        </div>
        <h2 className="font-display text-ink mb-2 text-xl font-semibold">{config.title}</h2>
        <p className="text-ink-muted mx-auto mb-6 max-w-xs text-sm">{config.body}</p>
        <div className="flex justify-center gap-2">
          {state === "FAILED" ? (
            <>
              <Button onClick={onRetry} className="btn-siba-primary border-0">
                <RefreshCw className="mr-2 size-4" />
                Try again
              </Button>
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </>
          ) : (
            <Button onClick={onClose} className="btn-siba-primary border-0">
              {state === "CONFIRMED" ? "Done" : "Close"}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
