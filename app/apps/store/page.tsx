"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { Package, Plus, Search } from "lucide-react"

import { SectionHeader } from "@/components/section-header"
import { AppCard } from "@/components/app-card"
import { AppDetailModal } from "@/components/app-detail-modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StoreContentSkeleton } from "@/components/skeletons"
import { fetchStoreCards, type AppCard as AppCardData } from "@/lib/apps"

/**
 * App Store — browse the applications available on the platform.
 *
 * Matches My Apps' layout (content SectionHeader, full-width grid). Clicking a
 * card opens its detail modal, whose header carries the Subscribe call-to-action
 * that leads into the per-app subscribe → payment flow. Cards carry only guarded
 * fields (no launch URL).
 */
export default function AppStorePage() {
  const [loading, setLoading] = useState(true)
  const [apps, setApps] = useState<AppCardData[]>([])
  const [query, setQuery] = useState("")
  const [detailApp, setDetailApp] = useState<AppCardData | null>(null)

  useEffect(() => {
    void (async () => {
      const cards = (await fetchStoreCards()) ?? []
      setApps(cards)
      setLoading(false)

      /**
       * Arriving from the app-bar search, which links here as `?app=<id>`.
       *
       * Read off `window.location` rather than `useSearchParams`, which would
       * opt this page out of static prerendering (Next requires a Suspense
       * boundary around it) for a parameter that is absent on almost every
       * visit. Resolved AFTER the fetch because the modal takes the card, not
       * the id.
       */
      const wanted = new URLSearchParams(window.location.search).get("app")
      if (wanted) {
        const match = cards.find((a) => a.id === wanted)
        // Unknown id — a stale link, or an app this tenant can't see. Fall back
        // to the plain store rather than an empty modal.
        if (match) setDetailApp(match)
      }
    })()
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return apps
    return apps.filter(
      (a) =>
        a.title.toLowerCase().includes(q) || (a.description ?? "").toLowerCase().includes(q),
    )
  }, [apps, query])

  return (
    <>
      <SectionHeader
        title="App Store"
        subtitle="Browse applications available on the Siba platform"
        actions={
          <>
            <Button asChild variant="outline" className="flex items-center gap-2">
              <Link href="/apps">
                <Package className="h-4 w-4" />
                <span>My Apps</span>
              </Link>
            </Button>
            {/* Request App — hidden for now, kept for when it comes back.
            The `Plus` import above is retained on purpose so restoring this is
            a plain uncomment.
            <Button asChild className="btn-siba-primary flex items-center gap-2 border-0">
              <Link href="/apps/request">
                <Plus className="h-4 w-4" />
                <span>Request App</span>
              </Link>
            </Button>
            */}
          </>
        }
      />

      {/* Control row — same inline search as My Apps. */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="text-ink-muted absolute top-2.5 left-3 h-4 w-4" />
          <Input
            placeholder="Search the store…"
            className="border-outline bg-surface-lowest pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <StoreContentSkeleton />
      ) : (
        <div className="animate-fadeInUp">
          {filtered.length > 0 ? (
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 xl:grid-cols-4">
              {filtered.map((app) => (
                <AppCard key={app.id} app={app} onOpen={() => setDetailApp(app)} />
              ))}
            </div>
          ) : (
            <div className="glass-card p-10 text-center">
              <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid h-14 w-14 place-items-center rounded-md">
                <Package className="h-6 w-6" />
              </div>
              <h3 className="font-display text-ink mb-2 text-lg font-medium">
                {query ? "No matching applications" : "The store is empty"}
              </h3>
              <p className="text-ink-muted mx-auto max-w-md text-sm">
                {query
                  ? "Try a different search."
                  : "No applications are available yet. Check back soon."}
              </p>
            </div>
          )}
        </div>
      )}

      <AppDetailModal app={detailApp} onClose={() => setDetailApp(null)} />
    </>
  )
}
