"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  Building2,
  Camera,
  Check,
  ChevronRight,
  Package,
  ShoppingCart,
  Users,
} from "lucide-react"
import { storage } from "@sibaui/core"

import { Button } from "@/components/ui/button"
import {
  agoLabel,
  clearSubscribeIntent,
  loadSubscribeIntent,
  type SubscribeIntent,
} from "@/lib/subscribe-intent"
import type { UserOrganization } from "@/types/organization"

/**
 * Organization-registered confirmation. Flat and factual — a summary of what
 * was created, the interrupted purchase (when a Subscribe click brought them
 * through onboarding), and a realistic next-steps checklist: divided rows, not
 * floating cards.
 */
export default function OrganizationRegisteredPage() {
  const router = useRouter()
  const [orgName, setOrgName] = useState<string>("")
  const [intent, setIntent] = useState<SubscribeIntent | null>(null)
  const [today, setToday] = useState<string>("")

  useEffect(() => {
    const org = storage.getJsonSession("ouid") as UserOrganization | null
    setOrgName(org?.organizationName ?? "")
    setIntent(loadSubscribeIntent())
    setToday(
      new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }),
    )
  }, [])

  const completePurchase = () => {
    if (!intent) return
    clearSubscribeIntent()
    router.push(
      `/apps/subscribe/${intent.appId}${intent.planId ? `?plan=${intent.planId}` : ""}`,
    )
  }

  const steps = [
    {
      icon: Camera,
      title: "Complete your organization profile",
      body: "Add a logo, contact details and a description so your team recognizes the workspace.",
      href: "/apps/organization",
    },
    {
      icon: Users,
      title: "Invite your team",
      body: "Each member gets a secure email link and sets their own password.",
      href: "/apps/members",
    },
    {
      icon: Package,
      title: "Pick your applications",
      body: "Browse the App Store and subscribe your organization to what it needs.",
      href: "/apps/store",
    },
  ]

  return (
    <div className="animate-fadeInUp mx-auto max-w-2xl py-8">
      {/* ── Confirmation ──────────────────────────────────────────────────── */}
      <div className="flex items-start gap-4">
        <span className="bg-success/10 text-success grid size-12 shrink-0 place-items-center rounded-full">
          <Check className="size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-ink text-2xl font-semibold tracking-tight">
            {orgName ? `${orgName} is registered` : "Your organization is registered"}
          </h1>
          <p className="text-ink-muted mt-1.5 text-sm leading-relaxed">
            Your workspace is now a fully-registered organization, and you&apos;re its owner.
          </p>
        </div>
      </div>

      {/* Factual summary — a receipt, not a poster. */}
      <dl className="border-outline/50 mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-y py-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-ink-muted text-xs">Organization</dt>
          <dd className="text-ink mt-0.5 truncate font-medium">{orgName || "—"}</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-xs">Workspace type</dt>
          <dd className="text-ink mt-0.5 font-medium">Company</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-xs">Your role</dt>
          <dd className="text-ink mt-0.5 font-medium">Owner</dd>
        </div>
        <div>
          <dt className="text-ink-muted text-xs">Registered</dt>
          <dd className="text-ink mt-0.5 font-medium">{today || "—"}</dd>
        </div>
      </dl>

      {/* ── The reason they came — finish the purchase they started. ─────── */}
      {intent && (
        <div className="border-primary/40 bg-primary/[0.05] mt-6 rounded-xl border p-5">
          <div className="flex items-start gap-3">
            <span className="gradient-primary grid size-10 shrink-0 place-items-center rounded-md">
              <ShoppingCart className="size-5 text-white" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-ink text-sm font-semibold">
                Finish subscribing to {intent.appTitle}
              </h2>
              <p className="text-ink-muted mt-1 text-sm leading-relaxed">
                You clicked Subscribe on{" "}
                <span className="text-ink font-medium">{intent.appTitle}</span>{" "}
                {agoLabel(intent.clickedAt)} — registering your organization was the only step in
                the way. Pick up where you left off and complete the purchase for{" "}
                {orgName || "your new organization"}.
              </p>
              <Button onClick={completePurchase} className="btn-siba-primary mt-4 border-0">
                Complete your subscription
                <ArrowRight className="ml-1.5 size-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Next steps — divided rows, in the order people actually do them. */}
      <h2 className="text-ink mt-10 text-sm font-semibold">Next steps</h2>
      <div className="divide-outline/50 border-outline/50 mt-2 divide-y border-y">
        {steps.map((step) => (
          <Link
            key={step.title}
            href={step.href}
            className="hover:bg-surface-high/40 group flex items-center gap-4 px-1 py-4 transition-colors duration-200"
          >
            <span className="bg-surface-high text-link grid size-9 shrink-0 place-items-center rounded-md">
              <step.icon className="size-4.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="text-ink block text-sm font-medium">{step.title}</span>
              <span className="text-ink-muted block text-xs leading-relaxed">{step.body}</span>
            </span>
            <ChevronRight className="text-ink-muted group-hover:text-link size-4 shrink-0 transition-colors duration-200" />
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <Button asChild className="btn-siba-primary border-0">
          <Link href="/apps">Go to My Apps</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/apps/organization">
            <Building2 className="mr-1.5 size-4" />
            Organization settings
          </Link>
        </Button>
      </div>
    </div>
  )
}
