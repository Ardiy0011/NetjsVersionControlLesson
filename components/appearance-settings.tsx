"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Check, PanelLeftClose, PanelLeftDashed, RotateCcw } from "lucide-react"

import {
  applyAppearance,
  getAppearance,
  isDark,
  normalizeHex,
  SURFACE_BLURBS,
  SURFACE_LABELS,
  THEME_BLURBS,
  THEME_LABELS,
  THEME_SWATCHES,
  THEMES,
  DEFAULTS,
  type Appearance,
  type CollapseMode,
  type SurfaceKey,
  type Theme,
} from "@/lib/appearance"
import { COLLAPSE_MODE_EVENT } from "@/lib/use-collapse-mode"
import { cn } from "@/lib/utils"

const SURFACES: SurfaceKey[] = ["rail", "appbar", "content"]

/**
 * A starting palette for the colour pickers.
 *
 * Not a restriction — the native picker beside it reaches every colour. These
 * are here because "pick any colour" is a worse prompt than "pick one of these,
 * or any colour": the swatches are drawn from the Siba palette and its
 * neighbours, so the common answer is one click rather than a colour wheel.
 */
const PRESETS = [
  "#0a1420", "#0c1421", "#0f1a2e", "#122031", "#1f2733",
  "#33373d", "#3b4452", "#475569", "#0d99f0", "#337ab7",
  "#012060", "#0f9d76", "#7c5cf5", "#b8943f", "#8a3d52",
  "#e9eef7", "#eff3f9", "#f4f6fa", "#f7f9fc", "#ffffff",
]

/**
 * Appearance — the theme, the three surface colours, and the rail's collapse
 * behaviour.
 *
 * Lives on the settings page rather than in the app-bar menu because it is no
 * longer a list of names: previewing a theme needs swatches, and a colour
 * picker needs somewhere to put a picker. `id="appearance"` is what the app
 * bar's Themes row targets.
 *
 * Everything here applies IMMEDIATELY and to the live shell — the page you are
 * looking at is the preview. There is no Apply button because there is nothing
 * to apply: `applyAppearance` writes the tokens onto <html>, which is what the
 * rail and the app bar behind this page are already reading.
 */
export function AppearanceSettings() {
  const [appearance, setAppearance] = useState<Appearance | null>(null)

  // The section is reached by hash from the app bar. Next does not scroll to a
  // hash that was not in the DOM at navigation time, and this is a client
  // component below the fold, so it has to do it itself once mounted.
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    setAppearance(getAppearance())
    if (window.location.hash === "#appearance") {
      requestAnimationFrame(() =>
        section.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      )
    }
  }, [])

  const commit = useCallback((next: Appearance, persist = true) => {
    setAppearance(next)
    applyAppearance(next, persist)
    if (persist) window.dispatchEvent(new Event(COLLAPSE_MODE_EVENT))
  }, [])

  // Nothing renders until the saved appearance is known: a first paint showing
  // "Light" selected when the user is on Midnight would be a visible lie, and
  // reading localStorage during render would be a hydration mismatch.
  if (!appearance) {
    return (
      <section id="appearance" className="glass-card mb-5 p-5">
        <h2 className="text-ink mb-1 text-sm font-semibold">Appearance</h2>
        <p className="text-ink-muted text-xs">Loading your theme…</p>
      </section>
    )
  }

  const setSurface = (key: SurfaceKey, hex: string | null, persist = true) => {
    const surfaces = { ...appearance.surfaces }
    if (hex) surfaces[key] = hex
    else delete surfaces[key]
    commit({ ...appearance, surfaces }, persist)
  }

  return (
    <section ref={section} id="appearance" className="glass-card mb-5 scroll-mt-6 p-5">
      <h2 className="text-ink mb-1 text-sm font-semibold">Appearance</h2>
      <p className="text-ink-muted mb-4 text-xs">
        Themes, your own colours, and how the sidebar collapses. Changes apply as you
        make them — this page is the preview.
      </p>

      {/* ── Themes ──────────────────────────────────────────────────────── */}
      <h3 className="text-ink mb-2 text-xs font-semibold tracking-wide uppercase">Theme</h3>
      <div className="mb-6 grid gap-2 sm:grid-cols-2">
        {THEMES.map((t) => (
          <ThemeCard
            key={t}
            theme={t}
            selected={appearance.theme === t}
            onSelect={() => commit({ ...appearance, theme: t })}
          />
        ))}
      </div>

      {/* ── Custom surface colours ──────────────────────────────────────── */}
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="text-ink text-xs font-semibold tracking-wide uppercase">Your colours</h3>
        {SURFACES.some((k) => appearance.surfaces[k]) && (
          <button
            type="button"
            onClick={() => commit({ ...appearance, surfaces: {} })}
            className="text-link hover:text-primary flex items-center gap-1 text-xs transition-colors duration-200"
          >
            <RotateCcw className="size-3" />
            Reset all to theme
          </button>
        )}
      </div>
      <p className="text-ink-muted mb-3 text-xs">
        Recolour any part on its own. Text, hairlines and hover states are worked out
        from whatever you pick, so a dark sidebar in a light theme stays readable.
      </p>
      <div className="mb-6 space-y-2">
        {SURFACES.map((key) => (
          <SurfaceRow
            key={key}
            surfaceKey={key}
            value={appearance.surfaces[key] ?? null}
            onPreview={(hex) => setSurface(key, hex, false)}
            onCommit={(hex) => setSurface(key, hex, true)}
            onReset={() => setSurface(key, null, true)}
          />
        ))}
      </div>

      {/* ── Sidebar collapse ────────────────────────────────────────────── */}
      <h3 className="text-ink mb-2 text-xs font-semibold tracking-wide uppercase">
        Collapsed sidebar
      </h3>
      <p className="text-ink-muted mb-3 text-xs">What the toggle in the app bar does.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <CollapseCard
          mode="offcanvas"
          icon={<PanelLeftClose className="size-4" />}
          title="Hide completely"
          description="The rail slides off-screen and the page takes the full width."
          selected={appearance.collapseMode === "offcanvas"}
          onSelect={() => commit({ ...appearance, collapseMode: "offcanvas" })}
        />
        <CollapseCard
          mode="icon"
          icon={<PanelLeftDashed className="size-4" />}
          title="Shrink to icons"
          description="A thin rail of icons stays; hovering one shows its name."
          selected={appearance.collapseMode === "icon"}
          onSelect={() => commit({ ...appearance, collapseMode: "icon" })}
        />
      </div>
    </section>
  )
}

/** A theme, previewed as the three surfaces it actually changes plus its accent. */
function ThemeCard({
  theme,
  selected,
  onSelect,
}: {
  theme: Theme
  selected: boolean
  onSelect: () => void
}) {
  const [rail, appbar, content, accent] = THEME_SWATCHES[theme]
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "fluent-focus flex items-center gap-3 rounded-md border px-3 py-3 text-left transition-colors duration-200",
        selected
          ? "border-primary/60 bg-primary/8"
          : "border-outline/60 hover:border-primary/35 hover:bg-surface-high/50",
      )}
    >
      {/* A miniature of the shell: rail on the left, app bar above content,
          accent dot. It previews the thing the theme actually changes, which a
          single swatch cannot. */}
      <span
        className="border-outline/50 grid h-10 w-14 shrink-0 grid-cols-[6px_1fr] overflow-hidden rounded border"
        aria-hidden
      >
        <span style={{ backgroundColor: rail }} />
        <span className="grid grid-rows-[7px_1fr]">
          <span style={{ backgroundColor: appbar }} />
          <span className="relative" style={{ backgroundColor: content }}>
            <span
              className="absolute right-1 bottom-1 size-1.5 rounded-full"
              style={{ backgroundColor: accent }}
            />
          </span>
        </span>
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="text-ink text-sm font-medium">{THEME_LABELS[theme]}</span>
          {/* Read from DEFAULTS rather than hardcoding a theme name, so the
              badge follows the shipped default instead of drifting from it. */}
          {theme === DEFAULTS.theme && (
            <span className="border-outline/70 text-ink-muted rounded-full border px-1.5 py-px text-[10px] leading-none font-medium tracking-wide uppercase">
              Default
            </span>
          )}
        </span>
        <span className="text-ink-muted block text-xs leading-snug">{THEME_BLURBS[theme]}</span>
      </span>

      {selected && <Check className="text-primary size-4 shrink-0" />}
    </button>
  )
}

/** One recolourable region: swatch, native picker, hex field, presets, reset. */
function SurfaceRow({
  surfaceKey,
  value,
  onPreview,
  onCommit,
  onReset,
}: {
  surfaceKey: SurfaceKey
  value: string | null
  onPreview: (hex: string) => void
  onCommit: (hex: string) => void
  onReset: () => void
}) {
  // The typed field is separate state so a half-typed "#0d9" is not repeatedly
  // rejected as an invalid colour while the user is still typing it.
  const [typed, setTyped] = useState(value ?? "")
  useEffect(() => setTyped(value ?? ""), [value])

  const [open, setOpen] = useState(false)
  const swatch = value ?? "#0d99f0"

  return (
    <div className="border-outline/50 rounded-md border">
      <div className="flex items-center gap-3 px-3 py-2.5">
        <span
          className="border-outline/60 size-8 shrink-0 rounded border"
          style={{ backgroundColor: value ?? "transparent" }}
          aria-hidden
        >
          {!value && (
            /* An empty swatch would read as "black" or as broken. The slash says
               "no override" — this region is still following the theme. */
            <span className="text-ink-muted grid h-full w-full place-items-center text-[10px]">
              —
            </span>
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="text-ink block text-sm font-medium">
            {SURFACE_LABELS[surfaceKey]}
          </span>
          <span className="text-ink-muted block text-xs leading-snug">
            {value ? `Custom ${value}` : SURFACE_BLURBS[surfaceKey]}
          </span>
        </span>

        {value && (
          <button
            type="button"
            onClick={onReset}
            aria-label={`Reset ${SURFACE_LABELS[surfaceKey]} to the theme colour`}
            title="Back to the theme colour"
            className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-7 shrink-0 place-items-center rounded transition-colors duration-200"
          >
            <RotateCcw className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="border-outline/70 text-ink hover:border-primary/40 shrink-0 rounded border px-2.5 py-1 text-xs transition-colors duration-200"
        >
          {open ? "Done" : value ? "Change" : "Pick"}
        </button>
      </div>

      {open && (
        <div className="border-outline/40 space-y-3 border-t px-3 py-3">
          <div className="flex items-center gap-2">
            {/* The native picker: `onChange` fires continuously while dragging,
                so it previews without persisting; `onBlur` is the commit. That
                is what keeps a drag from writing a hundred entries to storage. */}
            <input
              type="color"
              value={swatch}
              onChange={(e) => onPreview(e.target.value)}
              onBlur={(e) => onCommit(e.target.value)}
              aria-label={`${SURFACE_LABELS[surfaceKey]} colour`}
              className="border-outline/60 h-8 w-12 cursor-pointer rounded border bg-transparent p-0.5"
            />
            <input
              type="text"
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value)
                const norm = normalizeHex(e.target.value)
                if (norm) onCommit(norm)
              }}
              placeholder="#0d99f0"
              spellCheck={false}
              aria-label={`${SURFACE_LABELS[surfaceKey]} hex value`}
              className="border-outline/70 bg-surface-low text-ink placeholder:text-ink-muted focus:border-primary h-8 w-28 rounded border px-2 font-mono text-xs outline-none transition-colors duration-200"
            />
            {typed && !normalizeHex(typed) && (
              <span className="text-warning text-xs">Not a colour</span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onCommit(hex)}
                title={hex}
                aria-label={hex}
                className={cn(
                  "size-6 rounded border transition-transform duration-200 hover:scale-110",
                  value === hex ? "border-primary ring-primary/40 ring-2" : "border-outline/60",
                )}
                style={{ backgroundColor: hex }}
              >
                {value === hex && (
                  <Check
                    className={cn("mx-auto size-3", isDark(hex) ? "text-white" : "text-ink")}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function CollapseCard({
  icon,
  title,
  description,
  selected,
  onSelect,
}: {
  mode: CollapseMode
  icon: React.ReactNode
  title: string
  description: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "fluent-focus flex items-start gap-3 rounded-md border px-3 py-3 text-left transition-colors duration-200",
        selected
          ? "border-primary/60 bg-primary/8"
          : "border-outline/60 hover:border-primary/35 hover:bg-surface-high/50",
      )}
    >
      <span className="bg-surface-high text-link mt-0.5 grid size-8 shrink-0 place-items-center rounded-md">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-ink block text-sm font-medium">{title}</span>
        <span className="text-ink-muted block text-xs leading-snug">{description}</span>
      </span>
      {selected && <Check className="text-primary mt-0.5 size-4 shrink-0" />}
    </button>
  )
}
