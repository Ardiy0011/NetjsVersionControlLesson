"use client"

import Link from "next/link"
import { use, useEffect, useState } from "react"
import { ArrowLeft } from "lucide-react"

import { SectionHeader } from "@/components/section-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SubscriptionFlow } from "@/components/subscription-flow"
import { fetchAppCard, type AppCard } from "@/lib/apps"
import { fetchPlansForApp, type Plan } from "@/lib/plans"

/**
 * Per-app subscribe flow — real pricing cards → checkout → confirmation, via the
 * shared SubscriptionFlow. App + plans come from the subscription service.
 */
export default function SubscribePage({ params }: { params: Promise<{ appId: string }> }) {
  const { appId } = use(params)
  const [app, setApp] = useState<AppCard | null>(null)
  const [plans, setPlans] = useState<Plan[] | null>(null)
  // Optional deep-link: /apps/subscribe/{id}?plan={planId} pre-selects a plan.
  const [initialPlanId, setInitialPlanId] = useState<string | undefined>(undefined)

  useEffect(() => {
    setInitialPlanId(new URLSearchParams(window.location.search).get("plan") ?? undefined)
    void (async () => {
      const [a, p] = await Promise.all([fetchAppCard(appId), fetchPlansForApp(appId)])
      setApp(a)
      setPlans(p)
    })()
  }, [appId])

  if (plans === null) {
    return (
      <>
        <SectionHeader title="Subscribe" subtitle="Choose a plan that fits your team" />
        <div className="grid items-start gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="border-outline/70 bg-surface-lowest rounded-xl border p-6">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="mt-4 h-9 w-32" />
              <Skeleton className="mt-5 h-9 w-full rounded-md" />
              <div className="border-outline/50 my-6 border-t" />
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="mt-2 h-3 w-2/3" />
            </div>
          ))}
        </div>
      </>
    )
  }

  return (
    <SubscriptionFlow
      plans={plans}
      initialPlanId={initialPlanId}
      title={app ? `Subscribe to ${app.title}` : "Subscribe"}
      subtitle="Choose a plan that fits your team"
      audience={app?.audience}
      contextLabel={app?.title}
      headerAction={
        <Button asChild variant="outline" className="flex items-center gap-2">
          <Link href="/apps/store">
            <ArrowLeft className="size-4" />
            Store
          </Link>
        </Button>
      }
    />
  )
}
