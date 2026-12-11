"use client"

import { useEffect, useState } from "react"
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  HardDrive,
  HelpCircle,
  Users,
  X,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import {
  fetchAppMetrics,
  formatBytes,
  formatMoment,
  METRICS_PREVIEW_MODE,
  type AppHealth,
  type AppMetrics,
} from "@/lib/app-metrics"

/**
 * Health treatments.
 *
 * Every state carries an icon AND a word, not just a colour — a red dot on its
 * own is unreadable to a colourblind user and invisible in forced-colours mode.
 * The colours are the existing status tokens, which are reserved for state and
 * never reused as decoration.
 */
const HEALTH: Record<AppHealth, { Icon: typeof CheckCircle2; label: string; className: string }> = {
  operational: {
    Icon: CheckCircle2,
    label: "Operational",
    className: "text-success bg-success/10 border-success/30",
  },
  degraded: {
    Icon: AlertTriangle,
    label: "Degraded",
    className: "text-warning bg-warning/10 border-warning/30",
  },
  down: {
    Icon: AlertTriangle,
    label: "Unavailable",
    className: "text-alert bg-alert/10 border-alert/30",
  },
  unknown: {
    Icon: HelpCircle,
    label: "Unknown",
    className: "text-ink-muted bg-surface-high border-outline/60",
  },
}

/**
 * One figure. A stat tile, not a chart — these are single current values with no
 * series and no time axis, and a plot would be decoration.
 *
 * A tile with no value renders an em-dash rather than disappearing, so the panel
 * keeps its shape and the gap is visibly "not measured" instead of "not a thing
 * we track".
 */
function Stat({
  Icon,
  label,
  value,
  sub,
}: {
  Icon: typeof Users
  label: string
  value: string | null
  sub?: string | null
}) {
  return (
    <div className="border-outline/60 bg-surface-low rounded-lg border p-4">
      <div className="text-ink-muted flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase">
        <Icon className="size-3.5" />
        {label}
      </div>
      {/* Value in ink, never a status colour — the tokens carry meaning here. */}
      <p className="font-display text-ink mt-1.5 text-xl font-bold tabular-nums">
        {value ?? <span className="text-ink-muted font-normal">—</span>}
      </p>
      {sub && <p className="text-ink-muted mt-0.5 text-[11px]">{sub}</p>}
    </div>
  )
}

/**
 * Application metrics — a medium modal opened from the app detail modal, showing
 * the state of the customer's own workspace for one application.
 *
 * Stacks ABOVE the detail modal (z-[60] over its z-50) rather than replacing it,
 * so closing this returns you to the app you were reading about.
 *
 * The data source does not exist yet (see lib/app-metrics.ts). Rather than fake
 * it, the panel renders its real layout with every figure blank and says plainly
 * that measurements aren't being collected — which is true, and is also exactly
 * what it will look like for a tenant that genuinely has no data.
 */
export function AppMetricsModal({
  appId,
  appTitle,
  organizationId,
  onClose,
}: {
  appId: string
  appTitle: string
  organizationId: string | null
  onClose: () => void
}) {
  /** undefined = still loading; null = nothing to show. */
  const [metrics, setMetrics] = useState<AppMetrics | null | undefined>(undefined)

  useEffect(() => {
    let cancelled = false
    setMetrics(undefined)
    void (async () => {
      const m = await fetchAppMetrics(appId, organizationId)
      if (!cancelled) setMetrics(m)
    })()
    return () => {
      cancelled = true
    }
  }, [appId, organizationId])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const loading = metrics === undefined
  const health = HEALTH[metrics?.health ?? "unknown"]

  const seats = metrics?.seats
  const seatValue = seats ? String(seats.used) : null
  const seatSub = seats
    ? seats.total == null
      ? "of unlimited"
      : `of ${seats.total} seats`
    : null

  return (
    <div
      className="bg-ink/40 animate-fade-in fixed inset-0 z-[60] grid place-items-center p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${appTitle} metrics`}
    >
      <div
        className="bg-surface-lowest border-outline/60 animate-pop w-full max-w-2xl overflow-hidden rounded-2xl border shadow-[0_28px_80px_-28px_rgba(15,23,35,0.55)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-outline/50 flex items-center gap-3 border-b p-5">
          <span className="gradient-primary grid size-10 shrink-0 place-items-center rounded-lg">
            <Activity className="size-5 text-white" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-ink truncate text-lg font-semibold">Usage &amp; state</h2>
              {/* Tied to the flag, not hand-placed: the badge cannot be left
                  behind after the real endpoint lands, and cannot go missing
                  while the numbers are invented. */}
              {METRICS_PREVIEW_MODE && (
                <span className="border-warning/40 bg-warning/10 text-warning shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase">
                  Sample data
                </span>
              )}
            </div>
            <p className="text-ink-muted truncate text-xs">{appTitle}</p>
          </div>

          {/* Health — colour, icon and word together. */}
          {loading ? (
            <Skeleton className="h-7 w-28 shrink-0 rounded-md" />
          ) : (
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold",
                health.className,
              )}
            >
              <health.Icon className="size-3.5" />
              {health.label}
            </span>
          )}

          <button
            onClick={onClose}
            aria-label="Close"
            className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-9 shrink-0 place-items-center rounded-md transition-colors duration-200"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="border-outline/60 bg-surface-low rounded-lg border p-4">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="mt-2.5 h-6 w-16" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Said once, at the top, instead of repeated on every blank tile. */}
              {!metrics && (
                <div className="border-outline/70 bg-surface-low mb-4 rounded-lg border p-4">
                  <p className="text-ink text-sm font-medium">No measurements yet</p>
                  <p className="text-ink-muted mt-0.5 text-xs leading-relaxed">
                    We aren&apos;t collecting usage for {appTitle} yet. Nothing is wrong with
                    your workspace — the figures below will fill in once reporting is
                    switched on for this application.
                  </p>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <Stat Icon={Users} label="Seats in use" value={seatValue} sub={seatSub} />
                <Stat
                  Icon={Activity}
                  label="Active users"
                  value={metrics?.activeUsers30d != null ? String(metrics.activeUsers30d) : null}
                  sub="last 30 days"
                />
                <Stat
                  Icon={HardDrive}
                  label="Storage used"
                  value={formatBytes(metrics?.storageBytes)}
                />
                <Stat
                  Icon={Database}
                  label="Uptime"
                  value={metrics?.uptime30d != null ? `${metrics.uptime30d}%` : null}
                  sub="last 30 days"
                />
              </div>

              <div className="border-outline/50 text-ink-muted mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-4 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5" />
                  Last activity: {formatMoment(metrics?.lastActivityAt) ?? "—"}
                </span>
                {formatMoment(metrics?.generatedAt) && (
                  <span>Measured {formatMoment(metrics?.generatedAt)}</span>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
