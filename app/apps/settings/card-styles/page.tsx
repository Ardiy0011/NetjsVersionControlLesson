"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { AppWindow, ArrowLeft, Check, MousePointerClick } from "lucide-react"

import { SectionHeader } from "@/components/section-header"
import { AudienceBadge } from "@/components/app-card"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  CARD_STYLES,
  getCardStyleId,
  setCardStyleId,
  type CardStyle,
  type CardStyleId,
} from "@/lib/card-style"

/**
 * Card style chooser — pick how the app cards (My Apps / App Store) react to
 * hover. Each option below is a LIVE preview: hover it to feel the interaction.
 * Colours and patterns are identical across templates — only the interaction
 * changes. The choice persists per browser and applies immediately.
 */

/** A miniature app card that mirrors AppCard's structure for honest previews. */
function PreviewCard({ style }: { style: CardStyle }) {
  return (
    <div className={cn("block w-full rounded-lg p-[15px] text-left", style.className)}>
      <div className="border-outline/60 bg-surface-lowest flex aspect-square flex-col overflow-hidden rounded-md border transition-colors duration-200">
        <div className="media-placeholder relative flex basis-[46%] items-center justify-center overflow-hidden" />
        <div className="flex flex-1 flex-col p-3">
          <div className="flex items-start gap-2">
            <span className="border-outline/60 bg-surface-low text-link grid size-8 shrink-0 place-items-center overflow-hidden rounded-md border">
              <AppWindow style={{ width: 16, height: 16 }} />
            </span>
            <div className="min-w-0 flex-1">
              <h4 className="text-ink truncate text-sm font-medium">Sample app</h4>
              <p className="text-ink-muted mt-0.5 line-clamp-2 text-[11px] leading-relaxed">
                Hover this card to preview the interaction.
              </p>
            </div>
          </div>
          <div className="mt-auto pt-2">
            <AudienceBadge audience="Both" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CardStylesPage() {
  const [selected, setSelected] = useState<CardStyleId | null>(null)
  const [saved, setSaved] = useState(false)

  // Read after mount — localStorage is client-only.
  useEffect(() => {
    setSelected(getCardStyleId())
  }, [])

  const choose = (id: CardStyleId) => {
    setSelected(id)
    setCardStyleId(id)
    setSaved(true)
    setTimeout(() => setSaved(false), 1600)
  }

  return (
    <>
      <SectionHeader
        title="Card style"
        subtitle="Choose how your app cards react when you hover them — colours never change, only the feel"
        actions={
          <div className="flex items-center gap-3">
            {saved && (
              <span className="text-success animate-fade-in flex items-center gap-1.5 text-xs">
                <Check className="size-3.5" />
                Saved
              </span>
            )}
            <Button asChild variant="outline" className="flex items-center gap-2">
              <Link href="/apps/settings">
                <ArrowLeft className="size-4" />
                Settings
              </Link>
            </Button>
          </div>
        }
      />

      <div className="bg-surface-high/50 mb-8 flex items-start gap-3 rounded-lg p-4">
        <span className="gradient-primary grid size-10 shrink-0 place-items-center rounded-md">
          <MousePointerClick className="size-5 text-white" />
        </span>
        <p className="text-ink-muted text-sm leading-relaxed">
          Every preview below is live — move your mouse over a card to feel its interaction,
          then click <span className="text-ink font-medium">Use this style</span>. Your choice
          applies to My Apps and the App Store straight away.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {CARD_STYLES.map((style) => {
          const active = selected === style.id
          return (
            <section
              key={style.id}
              className={cn(
                "rounded-xl border p-5 transition-colors duration-200",
                active
                  ? "border-primary/60 bg-primary/[0.04]"
                  : "border-outline/70 bg-surface-lowest",
              )}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-ink flex items-center gap-2 text-sm font-semibold">
                    <span
                      className={cn(
                        "grid size-5 place-items-center rounded-full text-[11px] font-bold",
                        active ? "gradient-primary text-white" : "bg-surface-high text-ink-muted",
                      )}
                    >
                      {style.order}
                    </span>
                    {style.name}
                    {style.id === "tilt" && (
                      <span className="text-ink-muted bg-surface-high rounded-md px-1.5 py-0.5 text-[10px] font-medium">
                        Original
                      </span>
                    )}
                  </h3>
                  <p className="text-ink-muted mt-1 text-xs leading-relaxed">{style.description}</p>
                </div>
                {active && (
                  <span className="text-success bg-success/10 flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold">
                    <Check className="size-3" />
                    In use
                  </span>
                )}
              </div>

              {/* Live preview — constrained so the aspect-square card stays small. */}
              <div className="mx-auto max-w-[220px]">
                <PreviewCard style={style} />
              </div>

              <Button
                onClick={() => choose(style.id)}
                disabled={active}
                variant={active ? "outline" : "default"}
                className={cn("mt-4 w-full border-0", !active && "btn-siba-primary")}
              >
                {active ? "Selected" : "Use this style"}
              </Button>
            </section>
          )
        })}
      </div>
    </>
  )
}
