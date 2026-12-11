"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { SectionHeader } from "@/components/section-header"
import { Button } from "@/components/ui/button"
import { RegisterOrganizationForm } from "@/components/register-organization-form"

/**
 * Company onboarding reached from the org picker (before an org is selected, so
 * it can't live inside the app shell). Carries its own minimal brand bar; the
 * form itself is the shared, card-less component used in-app too.
 */
export default function RegisterOrganizationPage() {
  return (
    <div className="app-textured min-h-screen">
      <header className="glass sticky top-0 z-10 w-full px-6 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Link href="/org-select" className="flex items-center gap-2.5">
            <span className="font-display text-ink text-base font-semibold tracking-tight">
              Siba<span className="text-link">Apps</span>
            </span>
          </Link>
          <Link
            href="/org-select"
            className="text-ink-muted hover:text-link flex items-center gap-1.5 text-sm transition-colors duration-200"
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-10">
        <SectionHeader
          title="Register your organization"
          subtitle="Set up a company workspace so you can invite your team"
          actions={
            <Button asChild variant="outline" className="flex items-center gap-2">
              <Link href="/org-select">
                <ArrowLeft className="size-4" />
                Back
              </Link>
            </Button>
          }
        />
        <RegisterOrganizationForm cancelHref="/org-select" />
      </main>
    </div>
  )
}
