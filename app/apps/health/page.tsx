"use client"

import Link from "next/link"
import { LayoutGrid } from "lucide-react"

import { SectionHeader } from "@/components/section-header"
import { HealthBoard } from "@/components/health-board"
import { Button } from "@/components/ui/button"

/**
 * Service health — the customer's status page for the applications they pay for.
 *
 * Everything lives in `HealthBoard`; this file is the shell so the page reads
 * like every other one in the apps area (SectionHeader, then content).
 */
export default function HealthPage() {
  return (
    <>
      <SectionHeader
        title="Service health"
        subtitle="Whether the applications you subscribe to are working right now"
        actions={
          <Button asChild variant="outline" className="flex items-center gap-2">
            <Link href="/apps">
              <LayoutGrid className="size-4" aria-hidden />
              <span>My Apps</span>
            </Link>
          </Button>
        }
      />

      <HealthBoard />
    </>
  )
}
