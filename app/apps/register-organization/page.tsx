"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowLeft, ShoppingCart } from "lucide-react"

import { SectionHeader } from "@/components/section-header"
import { Button } from "@/components/ui/button"
import { RegisterOrganizationForm } from "@/components/register-organization-form"
import { loadSubscribeIntent, type SubscribeIntent } from "@/lib/subscribe-intent"

/**
 * Company onboarding, in the app shell. Reached from the sidebar's "Register
 * organization" item — or as the required step when an individual clicks
 * Subscribe on an organization-only app (the banner below explains that, and
 * the congrats page routes them back to complete the purchase).
 */
export default function RegisterOrganizationPage() {
  const [intent, setIntent] = useState<SubscribeIntent | null>(null)

  useEffect(() => {
    setIntent(loadSubscribeIntent())
  }, [])

  return (
    <>
      <SectionHeader
        title="Register your organization"
        subtitle="Set up a company workspace so you can invite your team"
        actions={
          <Button asChild variant="outline" className="flex items-center gap-2">
            <Link href="/apps">
              <ArrowLeft className="size-4" />
              Back
            </Link>
          </Button>
        }
      />

      {/* Why they're here — a subscribe attempt that needs an organization. */}
      {intent && (
        <div className="border-primary/40 bg-primary/[0.05] mb-6 flex max-w-2xl items-start gap-3 rounded-xl border p-4">
          <span className="gradient-primary grid size-9 shrink-0 place-items-center rounded-md">
            <ShoppingCart className="size-4 text-white" />
          </span>
          <p className="text-ink-muted text-sm leading-relaxed">
            <span className="text-ink font-medium">{intent.appTitle}</span> is built for
            organizations, so we just need your organization registered first. As soon as
            you&apos;re done we&apos;ll take you back to complete your subscription.
          </p>
        </div>
      )}

      <RegisterOrganizationForm cancelHref="/apps" />
    </>
  )
}
