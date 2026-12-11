"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  HelpCircle,
  Package,
  RefreshCw,
} from "lucide-react"
import { storage } from "@sibaui/core"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ensureOrgContext } from "@/lib/enter-app"
import {
  clockTime,
  fetchServiceHealth,
  timeAgo,
  type AppHealthView,
  type ServiceHealth,
  type ServiceStatus,
} from "@/lib/health"
import type { UserOrganization } from "@/types/organization"

/**
 * How often the board re-asks. The platform's own poller runs every two minutes,
 * so a faster cadence would mostly re-render the same snapshot; a slower one
 * would leave a recovered app looking down for longer than it was.
 */
const REFRESH_MS = 60_000

/** Relative labels ("4 minutes ago") go stale on their own. Re-render them. */
const TICK_MS = 30_000

/**
 * Status treatments.
 *
 * Every state carries an icon AND a word, never colour alone — a coloured dot on
 * its own is unreadable to a colourblind user and invisible in forced-colours
 * mode. The colours are the existing status tokens, reserved for state and never
 * reused as decoration.
 */
const STATUS: Record<
  ServiceStatus,
  {
    Icon: typeof CheckCircle2
    label: string
    /** Pill treatment. */
    pill: string
    /** Tint for the banner's icon plate. */
    plate: string
    dot: string
  }
> = {
  operational: {
    Icon: CheckCircle2,
    label: "Operational",
    pill: "text-success bg-success/10 border-success/30",
    plate: "bg-success/10 text-success",
    dot: "bg-success",
  },
  degraded: {
    Icon: AlertTriangle,
    label: "Degraded",
    pill: "text-warning bg-warning/10 border-warning/30",
    plate: "bg-warning/10 text-warning",
    dot: "bg-warning",
  },
  unavailable: {
    Icon: CircleSlash,
    label: "Unavailable",
    pill: "text-alert bg-alert/10 border-alert/30",
    plate: "bg-alert/10 text-alert",
    dot: "bg-alert",
  },
  unknown: {
    Icon: HelpCircle,
    label: "Not reporting",
    pill: "text-ink-muted bg-surface-high border-outline/60",
    plate: "bg-surface-high text-ink-muted",
    dot: "bg-ink-muted",
  },
}

/**
 * The banner's sentence.
 *
 * Written for someone who is on this page because something felt wrong, so it
 * answers "can I work?" before anything else. "Not reporting" gets its own
 * wording on purpose: nobody looked is not the same as it's broken, and reading
 * one as the other sends a customer chasing an outage that isn't happening.
 */
function headline(health: ServiceHealth): { title: string; body: string } {
  const count = health.applications.length
  const unwell = health.applications.filter((a) => a.status !== "operational")
  const named = unwell
    .slice(0, 2)
    .map((a) => a.title)
    .join(" and ")
  const andMore = unwell.length > 2 ? ` and ${unwell.length - 2} more` : ""

  switch (health.overall) {
    case "operational":
      return {
        title: "All systems operational",
        body:
          count === 0
            ? "The platform is running normally."
            : `Your ${count === 1 ? "application is" : `${count} applications are`} running normally.`,
      }
    case "degraded":
      return {
        title: "Running, with a problem",
        body: unwell.length
          ? `${named}${andMore} may be slower than usual. You can keep working — we're on it.`
          : "Some parts of the platform are slower than usual. You can keep working.",
      }
    case "unavailable":
      return {
        title: "Something is down",
        body: unwell.length
          ? `${named}${andMore} can't be opened right now. It will come back on its own as soon as it recovers — you don't need to do anything.`
          : "Part of the platform isn't answering right now. We're on it.",
      }
    default:
      return {
        title: "Status unavailable",
        body: "We couldn't establish the current state. This says nothing about your applications — only that the check itself didn't complete.",
      }
  }
}

/** The status pill — colour, icon and word together. */
function StatusPill({ status, className }: { status: ServiceStatus; className?: string }) {
  const s = STATUS[status]
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold",
        s.pill,
        className,
      )}
    >
      <s.Icon className="size-3.5" aria-hidden />
      {s.label}
    </span>
  )
}

/** One application. */
function AppRow({ app }: { app: AppHealthView }) {
  const checked = app.detailed ? timeAgo(app.checkedAt) : null
  const initial = app.title.trim().charAt(0).toUpperCase() || "?"

  return (
    <li
      className={cn(
        "border-outline/60 bg-surface-lowest rounded-lg border p-4",
        "hover:bg-surface-high/40 transition-colors duration-200",
      )}
    >
      <div className="flex items-center gap-3">
        <span className="border-outline/60 bg-surface-low grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border">
          {app.iconUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={app.iconUrl} alt="" className="size-full object-cover" loading="lazy" />
          ) : (
            <span className="text-ink-muted text-sm font-semibold">{initial}</span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-ink truncate font-medium">{app.title}</p>
          {/* Only claims a check time when a real report backed this row. */}
          {checked && <p className="text-ink-muted mt-0.5 text-xs">Checked {checked}</p>}
        </div>

        <StatusPill status={app.status} />
      </div>

      {/* Why, when it isn't well. A red pill with no reason sends people to
          support to ask the one question the row could have answered. */}
      {app.status !== "operational" && (app.detail || app.components.length > 0) && (
        <div className="border-outline/50 mt-3 border-t pt-3">
          {app.detail && <p className="text-ink-muted text-xs leading-relaxed">{app.detail}</p>}
          {app.components.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
              {app.components.map((c) => (
                <span
                  key={c.name}
                  className="text-ink-muted inline-flex items-center gap-1.5 text-xs"
                >
                  <span
                    className={cn("size-1.5 shrink-0 rounded-full", STATUS[c.status].dot)}
                    aria-hidden
                  />
                  {c.name}
                  <span className="text-ink-muted/70">{STATUS[c.status].label}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </li>
  )
}

function BoardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="border-outline/60 bg-surface-lowest rounded-lg border p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="size-12 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-3.5 w-72" />
          </div>
        </div>
      </div>
      <div className="space-y-2.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="border-outline/60 bg-surface-lowest rounded-lg border p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="size-9 shrink-0 rounded-md" />
              <Skeleton className="h-4 w-40 flex-1" />
              <Skeleton className="h-7 w-28 shrink-0 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Service health — what a customer sees when they want to know whether the
 * applications they pay for are working.
 *
 * Deliberately small. This is not the admin health console: there are no probe
 * timings, no infrastructure hostnames and no history chart, because the
 * question being asked here is "can I work right now", and every extra number is
 * something a customer has to rule out before they get their answer.
 *
 * What it will and won't say is the whole design. Per-application component
 * detail exists only for platform administrators (the subscription service keeps
 * those reports behind `PlatformAdmin`); for everyone else a row carries the
 * status and nothing it cannot back up — no invented check time, no green from a
 * probe that never ran.
 */
export function HealthBoard() {
  const [health, setHealth] = useState<ServiceHealth | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [failed, setFailed] = useState(false)
  /** Bumped on a timer so relative labels age without a refetch. */
  const [, setTick] = useState(0)
  const orgId = useRef<string | null>(null)

  const load = useCallback(async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true)
    const data = await fetchServiceHealth(orgId.current)
    // A failed refresh keeps the last good board on screen and flags itself,
    // rather than blanking a page someone is reading during an incident.
    if (data) setHealth(data)
    setFailed(data === null)
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      // AWAIT the org context rather than sampling it — on a fresh sign-in it is
      // still in flight while this mounts, and a null read would silently scope
      // the board to the token's org instead of the one the user is in.
      await ensureOrgContext()
      if (cancelled) return
      const org = storage.getJsonSession("ouid") as UserOrganization | null
      orgId.current = org?.organizationId ?? null
      await load(false)
    })()
    return () => {
      cancelled = true
    }
  }, [load])

  useEffect(() => {
    const refresh = setInterval(() => void load(true), REFRESH_MS)
    const tick = setInterval(() => setTick((t) => t + 1), TICK_MS)
    return () => {
      clearInterval(refresh)
      clearInterval(tick)
    }
  }, [load])

  if (loading) return <BoardSkeleton />

  if (!health) {
    return (
      <div className="border-outline/60 bg-surface-lowest rounded-lg border p-8 text-center">
        <span className="bg-surface-high text-ink-muted mx-auto grid size-12 place-items-center rounded-lg">
          <HelpCircle className="size-6" aria-hidden />
        </span>
        <p className="text-ink mt-4 font-medium">We couldn&apos;t check right now</p>
        <p className="text-ink-muted mx-auto mt-1 max-w-md text-sm leading-relaxed">
          The status check itself didn&apos;t complete. That doesn&apos;t mean your applications are
          down — try again in a moment.
        </p>
        <Button
          variant="outline"
          className="mt-5 gap-2"
          onClick={() => void load(true)}
          disabled={refreshing}
        >
          <RefreshCw className={cn("size-4", refreshing && "animate-spin")} aria-hidden />
          Try again
        </Button>
      </div>
    )
  }

  const overall = STATUS[health.overall]
  const { title, body } = headline(health)
  const asOf = clockTime(health.asOf)

  return (
    <div className="animate-fadeInUp space-y-8">
      {/* ── The answer, before any detail ─────────────────────────────── */}
      <section
        className="border-outline/60 bg-surface-lowest rounded-lg border p-5 sm:p-6"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-start gap-4">
          <span className={cn("grid size-12 shrink-0 place-items-center rounded-lg", overall.plate)}>
            <overall.Icon className="size-6" aria-hidden />
          </span>

          <div className="min-w-0 flex-1">
            <h2 className="font-display text-ink text-xl leading-tight font-semibold tracking-tight">
              {title}
            </h2>
            <p className="text-ink-muted mt-1.5 max-w-2xl text-sm leading-relaxed">{body}</p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {asOf && (
              <span className="text-ink-muted hidden text-xs sm:inline">
                as of {asOf}
                {failed && " · refresh failed"}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => void load(true)}
              disabled={refreshing}
            >
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} aria-hidden />
              <span>Refresh</span>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Your applications ─────────────────────────────────────────── */}
      <section>
        <h3 className="text-ink-muted mb-3 text-[11px] font-semibold tracking-wide uppercase">
          Your applications
        </h3>

        {health.applicationsUnavailable ? (
          /* The lookup failed. Saying "you have none" here would read as a lost
             purchase, which is a far worse wrong answer than admitting a gap. */
          <div className="border-outline/60 bg-surface-lowest rounded-lg border p-6">
            <p className="text-ink text-sm font-medium">We couldn&apos;t list your applications</p>
            <p className="text-ink-muted mt-1 text-sm leading-relaxed">
              Your subscriptions are unaffected — we just couldn&apos;t read them for this check.
            </p>
          </div>
        ) : health.applications.length === 0 ? (
          <div className="border-outline/60 bg-surface-lowest rounded-lg border p-8 text-center">
            <span className="bg-surface-high text-ink-muted mx-auto grid size-12 place-items-center rounded-lg">
              <Package className="size-6" aria-hidden />
            </span>
            <p className="text-ink mt-4 font-medium">No applications yet</p>
            <p className="text-ink-muted mt-1 text-sm">
              Once you subscribe to an application its status will appear here.
            </p>
            <Button asChild variant="outline" className="mt-5 gap-2">
              <Link href="/apps/store">
                <Package className="size-4" aria-hidden />
                Browse the App Store
              </Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {health.applications.map((app) => (
              <AppRow key={app.id} app={app} />
            ))}
          </ul>
        )}
      </section>

      {/* ── The platform underneath them ──────────────────────────────── */}
      <section>
        <h3 className="text-ink-muted mb-3 text-[11px] font-semibold tracking-wide uppercase">
          Siba platform
        </h3>

        <div className="border-outline/60 bg-surface-lowest rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-ink truncate font-medium">{health.platform.name}</p>
              <p className="text-ink-muted mt-0.5 text-xs">
                Signing in, plans, invoices and app access
              </p>
            </div>
            <StatusPill status={health.platform.status} />
          </div>

          {/* Components are shown only when one of them is the reason something
              isn't well. A healthy platform doesn't need to itemise itself to a
              customer — that list is an admin's tool, not an answer to "can I
              work?". */}
          {health.platform.status !== "operational" && (
            <div className="border-outline/50 mt-3 border-t pt-3">
              {health.platform.detail && (
                <p className="text-ink-muted text-xs leading-relaxed">{health.platform.detail}</p>
              )}
              {health.platform.components.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                  {health.platform.components.map((c) => (
                    <span
                      key={c.name}
                      className="text-ink-muted inline-flex items-center gap-1.5 text-xs"
                    >
                      <span
                        className={cn("size-1.5 shrink-0 rounded-full", STATUS[c.status].dot)}
                        aria-hidden
                      />
                      {c.name}
                      <span className="text-ink-muted/70">
                        {STATUS[c.status].label}
                        {c.detail ? ` — ${c.detail}` : ""}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ── What this page is, so nobody has to guess ─────────────────── */}
      <p className="text-ink-muted max-w-3xl text-xs leading-relaxed">
        Every application is checked automatically every two minutes, and this page re-reads that
        result once a minute. An application that stops answering is put back the moment it recovers
        — nothing needs to be clicked. If something looks wrong here and you need help,{" "}
        <Link href="/apps/help-center" className="text-link underline-offset-2 hover:underline">
          contact support
        </Link>
        .
      </p>
    </div>
  )
}
