"use client"

import Link from "next/link"
import { use, useEffect, useState } from "react"
import { AlertCircle, CreditCard, Loader2, Lock, ShieldCheck } from "lucide-react"
import { storage } from "@sibaui/core"

import { PayShell } from "@/components/pay-shell"
import { Button } from "@/components/ui/button"
import { fetchInvoice, payMoney, simulatePayment, startCheckout, type InvoiceLite } from "@/lib/payments"
import type { UserOrganization } from "@/types/organization"
import { ROUTES, navPath } from "@/services/service"

type Screen = "loading" | "ready" | "redirecting" | "lapsed" | "error"

export default function PayPage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = use(params)
  const [screen, setScreen] = useState<Screen>("loading")
  const [error, setError] = useState<string | null>(null)
  const [detail, setDetail] = useState<{ amount: number; currency: string; plan: string; due?: string } | null>(null)

  useEffect(() => {
    void (async () => {
      // Auth-gate: bounce to login and come back here.
      const session = await fetch(ROUTES.session)
        .then((r) => r.json())
        .catch(() => null)
      if (!session?.data?.userId) {
        window.location.assign(navPath(`/login?returnTo=${encodeURIComponent(`/pay/${invoiceId}`)}`))
        return
      }

      // Prefer app state passed on the URL (from the subscribe/create flow).
      const q = new URLSearchParams(window.location.search)
      const qAmount = q.get("amount")
      const qPlan = q.get("plan")
      if (qAmount) {
        setDetail({ amount: Number(qAmount) || 0, currency: q.get("currency") || "GHS", plan: qPlan || "Subscription" })
        setScreen("ready")
        return
      }

      // Cold link (e.g. from a renewal email): look the invoice up for the org.
      const org = storage.getJsonSession("ouid") as UserOrganization | null
      const inv: InvoiceLite | null = org?.organizationId
        ? await fetchInvoice(org.organizationId, invoiceId)
        : null
      if (inv) {
        setDetail({ amount: inv.amount, currency: inv.currency, plan: inv.subscriptionPlanName, due: inv.dueDate })
      } else {
        // Still let them try to pay — the amount just isn't shown up front.
        setDetail(null)
      }
      setScreen("ready")
    })()
  }, [invoiceId])

  const pay = async () => {
    setScreen("redirecting")
    setError(null)
    const res = await startCheckout(invoiceId)
    if ("error" in res) {
      if (res.alreadyPaid) {
        window.location.assign(navPath("/apps/subscriptions"))
        return
      }
      if (res.lapsed) {
        setScreen("lapsed")
        return
      }
      setError(res.error)
      setScreen("error")
      return
    }
    // Belt-and-suspenders correlation if the return query is ever missing.
    try {
      sessionStorage.setItem(
        "siba-pay",
        JSON.stringify({ paymentId: res.paymentId, checkoutId: res.checkoutId, invoiceId, ts: Date.now() }),
      )
    } catch {
      /* ignore */
    }
    if (res.checkoutUrl) window.location.assign(res.checkoutUrl)
    else {
      setError("The payment session didn't return a checkout link.")
      setScreen("error")
    }
  }

  // DEV-ONLY: settle without the provider and route through the normal
  // confirmation screen. Never rendered in a production build (see below).
  const fakePay = async () => {
    setScreen("redirecting")
    setError(null)
    const res = await simulatePayment(invoiceId)
    if ("error" in res) {
      setError(res.error)
      setScreen("error")
      return
    }
    try {
      sessionStorage.setItem(
        "siba-pay",
        JSON.stringify({ paymentId: res.paymentId, checkoutId: res.checkoutId, invoiceId, ts: Date.now() }),
      )
    } catch {
      /* ignore */
    }
    window.location.assign(navPath(`/pay/return?checkoutid=${encodeURIComponent(res.checkoutId ?? "")}`))
  }
  const showFakePay = process.env.NODE_ENV !== "production"

  return (
    <PayShell>
      {screen === "loading" ? (
        <div className="glass-card grid place-items-center p-12">
          <Loader2 className="text-link size-7 animate-spin" />
        </div>
      ) : screen === "lapsed" ? (
        <div className="glass-card p-8 text-center">
          <div className="bg-warning/10 text-warning mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <AlertCircle className="size-6" />
          </div>
          <h1 className="font-display text-ink mb-2 text-lg font-semibold">This renewal has lapsed</h1>
          <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
            The window to renew this subscription has passed. You can start a fresh subscription any
            time.
          </p>
          <Button asChild className="btn-siba-primary border-0">
            <Link href="/apps/subscriptions">Start a new subscription</Link>
          </Button>
        </div>
      ) : screen === "error" ? (
        <div className="glass-card p-8 text-center">
          <div className="bg-alert/10 text-alert mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <AlertCircle className="size-6" />
          </div>
          <h1 className="font-display text-ink mb-2 text-lg font-semibold">Couldn&apos;t start payment</h1>
          <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">{error}</p>
          <div className="flex justify-center gap-2">
            <Button variant="outline" onClick={() => setScreen("ready")}>
              Try again
            </Button>
            <Button asChild className="btn-siba-primary border-0">
              <Link href="/apps/subscriptions">Back to subscriptions</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="glass-card p-8">
          <div className="gradient-primary mb-5 grid size-12 place-items-center rounded-xl text-white">
            <CreditCard className="size-6" />
          </div>
          <h1 className="font-display text-ink text-xl font-semibold tracking-tight">
            Complete your payment
          </h1>
          {detail ? (
            <div className="border-outline/60 bg-surface-lowest mt-5 rounded-lg border p-4">
              <div className="text-ink flex items-center justify-between text-sm">
                <span className="text-ink-muted">{detail.plan || "Subscription"}</span>
                <span className="font-display text-lg font-bold">
                  {payMoney(detail.amount, detail.currency)}
                </span>
              </div>
              {detail.due && (
                <p className="text-ink-muted mt-1 text-xs">
                  Due {new Date(detail.due).toLocaleDateString()}
                </p>
              )}
            </div>
          ) : (
            <p className="text-ink-muted mt-3 text-sm">
              You&apos;ll see the amount and pay securely on the next screen.
            </p>
          )}

          <Button
            onClick={pay}
            disabled={screen === "redirecting"}
            className="btn-siba-primary mt-6 w-full border-0"
            size="lg"
          >
            {screen === "redirecting" ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Redirecting to secure checkout…
              </>
            ) : (
              <>
                <Lock className="mr-2 size-4" />
                Pay {detail ? payMoney(detail.amount, detail.currency) : "now"}
              </>
            )}
          </Button>

          <p className="text-ink-muted mt-4 flex items-center justify-center gap-1.5 text-xs">
            <ShieldCheck className="size-3.5" />
            Secure hosted checkout — card & mobile money. You&apos;ll return here when it&apos;s done.
          </p>

          {showFakePay && (
            <div className="mt-6 border-t border-dashed border-outline/60 pt-4">
              <Button
                onClick={fakePay}
                disabled={screen === "redirecting"}
                variant="outline"
                className="w-full border-warning/50 text-warning hover:bg-warning/10"
                size="sm"
              >
                Simulate payment (dev — skips Hubtel)
              </Button>
              <p className="text-ink-muted mt-2 text-center text-[11px]">
                Local testing only. Marks this invoice paid without a real charge.
              </p>
            </div>
          )}
        </div>
      )}
    </PayShell>
  )
}
