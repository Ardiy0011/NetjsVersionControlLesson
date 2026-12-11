"use client"

import Link from "next/link"
import { Package, Receipt } from "lucide-react"

import { SectionHeader } from "@/components/section-header"
import { SubscriptionManager } from "@/components/subscription-manager"
import { Button } from "@/components/ui/button"

/**
 * Subscriptions — the management surface: every organization you belong to and
 * its subscriptions, with auto-renewal, cancellation and resume per
 * subscription. Plan shopping lives in the App Store; invoices in Billing.
 */
export default function SubscriptionsPage() {
  return (
    <>
      <SectionHeader
        title="Subscriptions"
        subtitle="Your organizations and their subscriptions — manage renewal and cancellation"
        actions={
          <>
            <Button asChild variant="outline" className="flex items-center gap-2">
              <Link href="/apps/invoices">
                <Receipt className="size-4" />
                Billing
              </Link>
            </Button>
            <Button asChild className="btn-siba-primary flex items-center gap-2 border-0">
              <Link href="/apps/store">
                <Package className="size-4" />
                App Store
              </Link>
            </Button>
          </>
        }
      />

      <div className="animate-fadeInUp">
        <SubscriptionManager />
      </div>
    </>
  )
}
