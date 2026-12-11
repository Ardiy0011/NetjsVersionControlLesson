"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  HelpCircle,
  Loader2,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { SectionHeader } from "@/components/section-header"
import { fetchProvisioningAttention } from "@/lib/provisioning"
import { fetchServiceHealth, type ServiceStatus } from "@/lib/health"
import { fetchAiSettings } from "@/lib/ai-settings"

/**
 * Platform administration — the operator's landing page, and since sign-in
 * routing sends administrators straight here, the first thing they see.
 *
 * WHAT HAPPENED TO THE OLD DASHBOARD: the previous /system-admin page showed
 * "CPU 28%", "Memory 42%", "2 warning alerts" and four tabs reading "… will be
 * displayed here". Every figure on it was a hardcoded literal — nothing was
 * measured, and nothing behind it was built. It was harmless as a mockup nobody
 * could find; promoted into the main rail, where an operator would reach for it
 * during an incident, invented infrastructure numbers are actively dangerous.
 *
 * So this page shows only what the platform genuinely reports today. It is
 * deliberately small. Tiles get added here when the thing behind them exists,
 * not before.
 *
 * The plates are also the ONLY route to Service health, Tenant provisioning and
 * the assistant's configuration from an admin's rail — those rows are rolled up
 * into this page (see components/apps-sidebar.tsx), so the plates are
 * navigation, not decoration, and are sized accordingly.
 */

/** Dot colour per status. The label carries the meaning; the dot is the glance. */
const STATUS_DOT: Record<ServiceStatus, { label: string; dot: string }> = {
  operational: { label: "Operational", dot: "bg-success" },
  degraded: { label: "Degraded", dot: "bg-warning" },
  unavailable: { label: "Unavailable", dot: "bg-alert" },
  unknown: { label: "Not reporting", dot: "bg-white/40" },
}

export default function PlatformAdminPage() {
  /** undefined = loading, null = the lookup failed. */
  const [platform, setPlatform] = useState<ServiceStatus | null | undefined>(undefined)
  const [attention, setAttention] = useState<number | null | undefined>(undefined)
  /** undefined = loading, null = couldn't read, else "is the assistant live?". */
  const [assistant, setAssistant] = useState<boolean | null | undefined>(undefined)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const [health, rows, ai] = await Promise.all([
        fetchServiceHealth(),
        fetchProvisioningAttention(30),
        fetchAiSettings(),
      ])
      if (cancelled) return
      // "Live" needs BOTH: a key on file and the switch on. Either alone means
      // the assistant is not answering anyone, which is what this tile reports.
      setAssistant(ai === null ? null : ai.hasApiKey && ai.isEnabled)
      setPlatform(health ? health.platform.status : null)
      // null = denied or unreachable. Rendering that as 0 would say "all clear"
      // on the strength of a failed request.
      setAttention(rows === null ? null : rows.length)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <SectionHeader
        title="Platform administration"
        subtitle="Operator tools for the whole platform, not for one organization"
      />

      <div className="animate-fadeInUp grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* ── Platform health ──────────────────────────────────────────── */}
        <ConsolePlate
          tone="platform"
          icon={Activity}
          title="Platform"
          subtitle="Accounts, billing and subscriptions — the services every organization depends on."
          href="/apps/health"
          cta="Service health"
          readout={
            platform === undefined ? (
              <PlateChip>
                <Loader2 className="size-3.5 animate-spin" />
                Checking
              </PlateChip>
            ) : (
              <PlateChip>
                <span
                  className={cn("size-2 rounded-full", STATUS_DOT[platform ?? "unknown"].dot)}
                  aria-hidden
                />
                {STATUS_DOT[platform ?? "unknown"].label}
              </PlateChip>
            )
          }
        />

        {/* ── Provisioning ─────────────────────────────────────────────── */}
        <ConsolePlate
          tone="tenant"
          icon={Database}
          title="Tenant provisioning"
          subtitle="Requests that failed, or that went quiet — the application never reported back."
          href="/apps/admin/provisioning"
          cta="Open provisioning"
          readout={
            attention === undefined ? (
              <PlateChip>
                <Loader2 className="size-3.5 animate-spin" />
                Checking
              </PlateChip>
            ) : attention === null ? (
              <PlateChip>
                <HelpCircle className="size-3.5" />
                Couldn&apos;t check
              </PlateChip>
            ) : attention === 0 ? (
              <PlateChip>
                <CheckCircle2 className="text-success size-3.5" />
                All clear
              </PlateChip>
            ) : (
              <PlateChip>
                <span className="bg-warning size-2 rounded-full" aria-hidden />
                {attention} need{attention === 1 ? "s" : ""} attention
              </PlateChip>
            )
          }
        />
        {/* ── AI assistant ─────────────────────────────────────────────── */}
        <ConsolePlate
          tone="assistant"
          icon={Bot}
          title="AI assistant"
          subtitle="The model behind the in-app assistant, and the key it uses."
          href="/apps/admin/ai"
          cta="Configure assistant"
          readout={
            assistant === undefined ? (
              <PlateChip>
                <Loader2 className="size-3.5 animate-spin" />
                Checking
              </PlateChip>
            ) : assistant === null ? (
              <PlateChip>
                <HelpCircle className="size-3.5" />
                Couldn&apos;t check
              </PlateChip>
            ) : assistant ? (
              <PlateChip>
                <span className="bg-success size-2 rounded-full" aria-hidden />
                Live
              </PlateChip>
            ) : (
              <PlateChip>
                <span className="bg-white/40 size-2 rounded-full" aria-hidden />
                Not configured
              </PlateChip>
            )
          }
        />
      </div>

      {/* Said plainly rather than mocked up. Four tabs promising user
          management, roles, backups and logs are not a roadmap — they are a
          screen that lies about what the platform can do. */}
      <div className="border-outline/60 bg-surface-lowest mt-4 flex items-start gap-3 rounded-lg border p-5">
        <AlertTriangle className="text-ink-muted mt-0.5 size-4 shrink-0" aria-hidden />
        <p className="text-ink-muted text-xs leading-relaxed">
          User management, roles and permissions, system logs and configuration are not built. They
          were previously listed here as empty tabs and in the old admin rail as links that
          returned 404; both have been removed rather than left to look available. User
          administration lives in the auth service for now.
        </p>
      </div>
    </>
  )
}

/** A readout pill sized to sit on a plate — glass, so the plate reads through it. */
function PlateChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
      {children}
    </span>
  )
}

/**
 * One console tile.
 *
 * The whole plate is the link, not just a control at its foot — these are the
 * operator's only route to two screens, and making them aim at a small button
 * to get there is friction on the exact path that matters most. The footer row
 * stays because it names the destination; it just isn't the only target.
 */
function ConsolePlate({
  tone,
  icon: Icon,
  title,
  subtitle,
  href,
  cta,
  readout,
}: {
  tone: "platform" | "tenant" | "assistant"
  icon: React.ComponentType<{ className?: string }>
  title: string
  subtitle: string
  href: string
  cta: string
  readout: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={cn(
        "console-plate group relative flex flex-col overflow-hidden p-6 transition-transform duration-200",
        // 1.01, not the button's 1.02: at this size the larger step reads as the
        // tile lurching rather than responding.
        "hover:scale-[1.01] focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none",
        `console-plate--${tone}`,
      )}
    >
      {/* Watermark. Large, nearly invisible, cropped by the plate edge — it
          gives the surface something to be lit ACROSS, which is most of what
          stops a gradient reading as a flat swatch. */}
      <Icon className="pointer-events-none absolute -right-6 -bottom-8 size-44 text-white/[0.06]" />

      <div className="relative flex items-start justify-between gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-md border border-white/15 bg-white/10 backdrop-blur-sm">
          <Icon className="size-5 text-white" />
        </span>
        {readout}
      </div>

      <h2 className="font-display relative mt-5 text-lg font-semibold tracking-tight text-white">
        {title}
      </h2>
      <p className="relative mt-1.5 max-w-sm text-sm leading-relaxed text-white/65">{subtitle}</p>

      <span className="relative mt-6 inline-flex items-center gap-2 text-sm font-medium text-white/85">
        {cta}
        <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
      </span>
    </Link>
  )
}
