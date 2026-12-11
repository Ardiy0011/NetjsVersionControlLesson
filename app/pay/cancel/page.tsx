"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { RefreshCw, XCircle } from "lucide-react"

import { PayShell } from "@/components/pay-shell"
import { Button } from "@/components/ui/button"

export default function PayCancelPage() {
  const [invoiceId, setInvoiceId] = useState<string | null>(null)

  useEffect(() => {
    // The invoice to retry comes from the pre-redirect stash.
    try {
      const s = JSON.parse(sessionStorage.getItem("siba-pay") || "{}")
      setInvoiceId(s.invoiceId ?? null)
    } catch {
      /* ignore */
    }
  }, [])

  return (
    <PayShell>
      <div className="glass-card p-8 text-center">
        <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid size-14 place-items-center rounded-full">
          <XCircle className="size-7" />
        </div>
        <h1 className="font-display text-ink mb-2 text-lg font-semibold">Payment cancelled</h1>
        <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
          You backed out of the checkout, so you haven&apos;t been charged. You can pick up where you
          left off any time.
        </p>
        <div className="flex justify-center gap-2">
          {invoiceId && (
            <Button asChild className="btn-siba-primary border-0">
              <Link href={`/pay/${invoiceId}`}>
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
