"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowLeft } from "lucide-react"

import { cn } from "@/lib/utils"

interface BackButtonProps {
  /** Where to go when there is nothing to go back to (fresh tab, deep link). */
  fallbackHref?: string
  label?: string
  className?: string
}

/**
 * "Back to where you were" — router.back(), not a fixed href.
 *
 * The legal and help pages are reached from a dozen places (the header
 * dropdown, the account page, the deletion dialog, a signup checkbox), so a
 * hardcoded destination is wrong most of the time. History is the only thing
 * that knows.
 *
 * When there IS no history — the page was opened in a new tab, or pasted in —
 * router.back() would leave the user stranded, so fall back to a sane route.
 * `history.length > 1` is checked after mount because it doesn't exist on the
 * server and would desync hydration.
 */
export function BackButton({
  fallbackHref = "/apps",
  label = "Back",
  className,
}: BackButtonProps) {
  const router = useRouter()
  const [canGoBack, setCanGoBack] = useState(false)

  useEffect(() => {
    setCanGoBack(window.history.length > 1)
  }, [])

  return (
    <button
      type="button"
      onClick={() => (canGoBack ? router.back() : router.push(fallbackHref))}
      className={cn(
        "text-ink-muted hover:text-link hover:border-outline border-outline/0 -ml-2 inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm transition-colors duration-200",
        className,
      )}
    >
      <ArrowLeft className="size-4" />
      {label}
    </button>
  )
}
