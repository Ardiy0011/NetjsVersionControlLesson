"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Gift, Megaphone, Sparkles, Users, X } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  fetchAnnouncements,
  type Announcement,
  type AnnouncementTone,
} from "@/lib/announcements"
import { companyOrganizations, fetchMyOrganizations } from "@/lib/organizations"
import { asset } from "@/services/service"

/**
 * Dismissal is PERMANENT, not per-session: closing the strip is read as "I don't
 * want this", so it must not reappear on the next sign-in. localStorage, not
 * sessionStorage — the old key is left behind deliberately so anyone carrying a
 * stale session flag simply starts from "not dismissed" once.
 *
 * Consequence worth knowing: this is one flag for the whole rotation, so a user
 * who dismisses never sees a LATER campaign either. If campaigns need to come
 * back, store dismissed ids here instead and hide only while every live id is
 * present.
 */
const DISMISS_KEY = "advert-dismissed"

/**
 * One-time register-organization nudge. Shown to individuals (no registered
 * organization) the first time they're inside the app, using the Feature
 * template. "Not now" or ✕ dismisses it FOREVER (localStorage) — after that the
 * admin-authored rotation takes the slot.
 *
 * This is the one banner that is NOT authored in the admin console, and stays
 * hard-coded on purpose: it is onboarding, not marketing. It has to exist on a
 * brand-new deployment where nobody has written a banner yet, and it is targeted
 * by a fact the banner audience system cannot express — "has never registered an
 * organization" is not a tenant type.
 */
const ORG_PROMPT_KEY = "org-register-prompt-dismissed"

const ORG_PROMPT: Announcement = {
  id: "org-register-prompt",
  text: "Working with a team?",
  detail:
    "Register an organization to invite colleagues and share subscriptions. You can keep using your personal workspace and switch between them at any time.",
  cta: "Register organization",
  href: "/apps/register-organization",
  tone: "brand",
  template: "feature",
  image: "/promo-team.svg",
  dwellMs: 9000,
}

// Solid, realistic tone treatments — not faded washes.
const TONE: Record<
  AnnouncementTone,
  { Icon: typeof Megaphone; chip: string; cta: string; kicker: string }
> = {
  brand: { Icon: Sparkles, chip: "gradient-primary", cta: "btn-siba-primary", kicker: "text-link" },
  info: {
    Icon: Megaphone,
    chip: "bg-link",
    cta: "bg-link hover:bg-link/90 text-white",
    kicker: "text-link",
  },
  gold: {
    Icon: Gift,
    chip: "bg-gold",
    cta: "bg-gold hover:bg-gold/90 text-white",
    kicker: "text-gold",
  },
  success: {
    Icon: Users,
    chip: "bg-success",
    cta: "bg-success hover:bg-success/90 text-white",
    kicker: "text-success",
  },
}

function Dots({ count, index }: { count: number; index: number }) {
  if (count <= 1) return null
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "size-1.5 rounded-full transition-colors duration-300",
            i === index ? "bg-link" : "bg-ink-muted/30",
          )}
        />
      ))}
    </div>
  )
}

/**
 * Announcement strip. Rotates through the banners the admin console has
 * published and scheduled.
 *
 * It renders as a floating overlay (absolute + high z-index) so it sits ON TOP of
 * the page content like a cover sheet — it never pushes the content down. The
 * apps content area is the positioning context (`@container/main` is relative).
 *
 * Each banner carries its OWN dwell time, so the rotation timer is rescheduled
 * per card rather than running on one global interval — a dense Spotlight can
 * linger while a one-line Compact bar passes quickly.
 */
export function AnnouncementBanner() {
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(false)
  // null = still deciding (nothing renders); true = show the one-time
  // register-organization prompt instead of the published rotation.
  const [orgPrompt, setOrgPrompt] = useState<boolean | null>(null)
  const [ads, setAds] = useState<Announcement[]>([])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      // The org prompt outranks the banners: an individual who hasn't dismissed
      // it sees it first. It never returns once dismissed or once they have a
      // registered organization.
      let promptDismissed = true
      try {
        promptDismissed = localStorage.getItem(ORG_PROMPT_KEY) === "1"
      } catch {
        /* ignore */
      }
      if (!promptDismissed) {
        const orgs = (await fetchMyOrganizations()) ?? []
        if (!cancelled && companyOrganizations(orgs).length === 0) {
          setOrgPrompt(true)
          setVisible(true)
          return
        }
      }
      if (cancelled) return
      setOrgPrompt(false)

      let dismissed = false
      try {
        dismissed = localStorage.getItem(DISMISS_KEY) === "1"
      } catch {
        /* ignore */
      }
      // Still fetch when dismissed? No — a dismissed strip will never render, so
      // the request would be pure waste on every page load.
      if (dismissed) return

      const live = await fetchAnnouncements()
      if (cancelled || live.length === 0) return
      setAds(live)
      setVisible(true)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // Rotate only in banner mode, and on the CURRENT card's own dwell time.
  // A timeout rescheduled per card rather than one interval, because the
  // interval would have to be the same for every banner.
  useEffect(() => {
    if (orgPrompt !== false || !visible || ads.length <= 1) return
    const dwell = ads[index]?.dwellMs ?? 9000
    const t = setTimeout(() => setIndex((i) => (i + 1) % ads.length), dwell)
    return () => clearTimeout(t)
  }, [orgPrompt, visible, ads, index])

  if (orgPrompt === null || !visible) return null
  if (!orgPrompt && ads.length === 0) return null

  const ad: Announcement = orgPrompt ? ORG_PROMPT : ads[index]
  if (!ad) return null

  const tone = TONE[ad.tone]
  const dotCount = orgPrompt ? 1 : ads.length

  const dismiss = () => {
    setVisible(false)
    try {
      // Both dismissals are final — neither the nudge nor the strip returns.
      localStorage.setItem(orgPrompt ? ORG_PROMPT_KEY : DISMISS_KEY, "1")
    } catch {
      /* ignore */
    }
  }

  const dismissBtn = (
    <button
      onClick={dismiss}
      aria-label={orgPrompt ? "Not now" : "Dismiss announcement"}
      className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-7 shrink-0 place-items-center rounded-md transition-colors duration-200"
    >
      <X className="size-4" />
    </button>
  )

  // The banner is mounted in the LAYOUT, so it survives navigation — following
  // the CTA must close it or it hovers over the next page.
  const ctaLink = (className: string) => (
    <Link
      href={ad.href}
      onClick={() => setVisible(false)}
      className={cn(className, tone.cta)}
    >
      {ad.cta}
      <ArrowRight className="size-3.5" />
    </Link>
  )

  const kicker = (
    <div className="mb-1.5 flex items-center gap-2">
      <span className={cn("grid size-6 place-items-center rounded-md text-white", tone.chip)}>
        <tone.Icon className="size-3.5" />
      </span>
      <span className={cn("text-[11px] font-semibold tracking-wide uppercase", tone.kicker)}>
        Announcement
      </span>
    </div>
  )

  // Floating panel — elevated so it reads as a sheet laid over the content.
  const float = "shadow-[0_18px_44px_-16px_rgba(15,23,35,0.42)]"

  let inner: React.ReactNode

  if (ad.template === "feature") {
    // ── Feature: copy left, artwork panel right ───────────────────────────────
    inner = (
      <div
        className={cn(
          "border-outline/60 bg-surface-lowest flex items-stretch overflow-hidden rounded-xl border",
          float,
        )}
      >
        <div className="min-w-0 flex-1 p-4 sm:p-5">
          {kicker}
          <p className="text-ink text-sm font-semibold sm:text-base">{ad.text}</p>
          {ad.detail && (
            <p className="text-ink-muted mt-1 line-clamp-2 max-w-xl text-xs sm:text-sm">
              {ad.detail}
            </p>
          )}
          <div className="mt-3 flex items-center gap-2">
            {ctaLink(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors duration-200",
            )}
            {orgPrompt && (
              <button
                onClick={dismiss}
                className="text-ink-muted hover:text-ink hover:bg-surface-high inline-flex h-8 items-center rounded-md px-3 text-xs font-medium transition-colors duration-200"
              >
                Not now
              </button>
            )}
          </div>
        </div>

        <div className="bg-surface-high relative hidden w-44 shrink-0 sm:block md:w-60">
          {/* `asset()` is required, not cosmetic: the app is served under the
              /sibaapps basePath, and Next does NOT rewrite a plain <img src>. A
              bare "/promo-hero.svg" leaves the sub-application and 404s against
              the parent site — which is why the artwork went blank. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset(ad.image!)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>

        <div className="flex items-start gap-2 p-3">
          <Dots count={dotCount} index={index} />
          {dismissBtn}
        </div>
      </div>
    )
  } else if (ad.template === "spotlight") {
    // ── Spotlight: artwork as a full-bleed band, copy beneath ─────────────────
    inner = (
      <div
        className={cn(
          "border-outline/60 bg-surface-lowest relative overflow-hidden rounded-xl border",
          float,
        )}
      >
        <div className="bg-surface-high relative h-28 w-full sm:h-36">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset(ad.image!)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>

        <div className="absolute top-3 right-3 flex items-start gap-2">{dismissBtn}</div>

        <div className="p-4 sm:p-5">
          {kicker}
          <p className="text-ink text-base font-semibold sm:text-lg">{ad.text}</p>
          {ad.detail && (
            <p className="text-ink-muted mt-1 line-clamp-2 max-w-2xl text-xs sm:text-sm">
              {ad.detail}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between gap-2">
            {ctaLink(
              "inline-flex h-9 items-center gap-1.5 rounded-md px-4 text-xs font-semibold transition-colors duration-200",
            )}
            <Dots count={dotCount} index={index} />
          </div>
        </div>
      </div>
    )
  } else {
    // ── Compact: one-line bar ─────────────────────────────────────────────────
    inner = (
      <div
        className={cn(
          "border-outline/60 bg-surface-lowest flex items-center gap-3 rounded-xl border px-4 py-3",
          float,
        )}
      >
        <span
          className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-white", tone.chip)}
        >
          <tone.Icon className="size-4.5" />
        </span>
        <p className="text-ink min-w-0 flex-1 truncate text-sm font-medium">{ad.text}</p>
        {ctaLink(
          "hidden h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors duration-200 sm:inline-flex",
        )}
        <Dots count={dotCount} index={index} />
        {dismissBtn}
      </div>
    )
  }

  // Cover-sheet overlay: sits over the content (z-40), aligned to the content
  // padding, out of the flow so nothing is pushed down.
  return (
    <div className="animate-fade-in pointer-events-none absolute inset-x-5 top-5 z-40 md:inset-x-8">
      <div className="pointer-events-auto">{inner}</div>
    </div>
  )
}
