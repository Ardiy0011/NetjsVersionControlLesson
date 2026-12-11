import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface SectionHeaderProps {
  /** The page / section title, rendered at the top of the content area (not the appbar). */
  title: string
  subtitle?: string
  /** Optional right-aligned actions (buttons, etc.). */
  actions?: ReactNode
  className?: string
}

/**
 * Content-area page title — mirrors SibaLegal.UI's list/page header treatment:
 * Inter, semibold, tight tracking, ink colour, with a muted subtitle and a
 * consistent gap to the content below. Titles live in the content, never in the
 * appbar (see SiteHeader).
 */
export function SectionHeader({ title, subtitle, actions, className }: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="font-display text-ink gold-underline text-2xl font-semibold leading-tight tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-ink-muted mt-3 text-sm">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}
