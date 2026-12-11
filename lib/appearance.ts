"use client"

/**
 * Appearance — the theme, the three surface colours a user may override, and how
 * the rail collapses.
 *
 * ── Two storage keys, on purpose ─────────────────────────────────────────────
 * `siba-theme` keeps its original contract (a bare theme name, a class on
 * <html>) because SibaLegal.UI reads the same key: a user who picks Slate here
 * gets Slate there. Everything this file adds is portal-only and lives under
 * `siba-appearance`, so the shared key never grows a shape the other app cannot
 * parse.
 *
 * ── Why the derived tokens are PERSISTED ─────────────────────────────────────
 * The pre-paint bootstrap has to be an inline string (it runs before React), so
 * anything it computes is a second implementation that can drift from this one.
 * Instead `applyAppearance` computes the CSS custom properties here, once, and
 * writes them into storage as a flat `{ "--rail-bg": "#0c1421", … }` map. The
 * bootstrap only replays that map. There is no colour maths in the inline
 * script, and therefore nothing to keep in step.
 */

export type Theme = "light" | "dark" | "slate" | "midnight" | "daylight"

/** The three regions a user can recolour independently. */
export type SurfaceKey = "rail" | "appbar" | "content"

/**
 * How the rail behaves when collapsed.
 *   · `offcanvas` — slides away entirely (the original behaviour, still default)
 *   · `icon`      — narrows to an icon rail, labels on hover
 */
export type CollapseMode = "offcanvas" | "icon"

export type Appearance = {
  theme: Theme
  /** Hex overrides. An absent key means "use the theme's own colour". */
  surfaces: Partial<Record<SurfaceKey, string>>
  collapseMode: CollapseMode
}

const THEME_KEY = "siba-theme"
const APPEARANCE_KEY = "siba-appearance"

export const THEMES: Theme[] = ["light", "dark", "slate", "midnight", "daylight"]

export const THEME_LABELS: Record<Theme, string> = {
  light: "Light",
  dark: "Radial Dark",
  slate: "Slate",
  midnight: "Midnight",
  daylight: "Daylight",
}

export const THEME_BLURBS: Record<Theme, string> = {
  light: "The Siba default. Tinted rail, warm canvas, cards that sit above it.",
  dark: "Deep navy with the banded radial rail — the signature dark treatment.",
  slate: "Muted cool grey. No blue, no texture, low contrast.",
  midnight: "Flat blue-black console. Signature blue held at every accent.",
  daylight: "Neutral enterprise light. White panels, hairline greys, no motif.",
}

/** Swatches for the theme cards, in reading order: rail, app bar, content, accent. */
export const THEME_SWATCHES: Record<Theme, [string, string, string, string]> = {
  light: ["#e9eef7", "#f7f9fc", "#eff3f9", "#0d99f0"],
  dark: ["#0f1a2e", "#161c26", "#10151e", "#0d99f0"],
  slate: ["#3b4452", "#f6f7f9", "#eef0f4", "#475569"],
  midnight: ["#0c1421", "#16202f", "#121b29", "#0d99f0"],
  daylight: ["#ffffff", "#ffffff", "#f7f8fa", "#0d99f0"],
}

export const SURFACE_LABELS: Record<SurfaceKey, string> = {
  rail: "Sidebar",
  appbar: "App bar",
  content: "Content background",
}

export const SURFACE_BLURBS: Record<SurfaceKey, string> = {
  rail: "The navigation rail down the left edge.",
  appbar: "The bar across the top — search, the assistant, your avatar.",
  content: "The canvas your pages and cards sit on.",
}

/**
 * What a user gets before they choose anything.
 *
 * Radial Dark, not Light and not the OS preference. It is the house theme —
 * the banded navy rail is the product's signature surface, and every user
 * should meet that first. `light` is still a theme anyone can pick; it is just
 * no longer what you land on.
 */
export const DEFAULTS: Appearance = {
  theme: "dark",
  surfaces: {},
  collapseMode: "offcanvas",
}

/** Every class a theme can put on <html>. Cleared before the new one goes on. */
const THEME_CLASSES = ["dark", "slate", "midnight", "daylight"]

/**
 * The classes each theme applies. Midnight rides on `dark` so it inherits every
 * `dark:` utility and `.dark *` rule, then re-points the palette on top — see
 * the `.midnight` block in globals.css.
 */
const THEME_APPLIED: Record<Theme, string[]> = {
  light: [],
  dark: ["dark"],
  slate: ["slate"],
  midnight: ["dark", "midnight"],
  daylight: ["daylight"],
}

/* ── Colour maths ─────────────────────────────────────────────────────────── */

function parseHex(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1]
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

/** Normalised `#rrggbb`, or null when the input is not a colour. */
export function normalizeHex(hex: string): string | null {
  const rgb = parseHex(hex)
  return rgb ? `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}` : null
}

/** WCAG relative luminance, 0 (black) → 1 (white). */
function luminance([r, g, b]: [number, number, number]): number {
  const f = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

/** True when text on this colour should be light rather than dark. */
export function isDark(hex: string): boolean {
  const rgb = parseHex(hex)
  return rgb ? luminance(rgb) < 0.42 : false
}

const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)))
const toHex = (rgb: number[]) =>
  `#${rgb.map((c) => clamp(c).toString(16).padStart(2, "0")).join("")}`

/** Move a colour toward white (amount > 0) or black (amount < 0). */
function shift(hex: string, amount: number): string {
  const rgb = parseHex(hex)
  if (!rgb) return hex
  const target = amount > 0 ? 255 : 0
  const t = Math.abs(amount)
  return toHex(rgb.map((c) => c + (target - c) * t))
}

/** `rgb(r g b / a)` — hairlines and hovers that must layer on any base colour. */
function alpha(hex: string, a: number): string {
  const rgb = parseHex(hex)
  return rgb ? `rgb(${rgb[0]} ${rgb[1]} ${rgb[2]} / ${a})` : hex
}

/**
 * The custom properties a chosen surface colour implies.
 *
 * A user picks ONE colour per region; everything that has to stay legible on it
 * — body text, muted text, hairlines, hover fills — is derived here rather than
 * asked for. Picking a near-black rail while in the Light theme has to keep the
 * nav labels readable, and nobody should have to configure that by hand.
 */
function surfaceTokens(key: SurfaceKey, hex: string): Record<string, string> {
  const dark = isDark(hex)
  const ink = dark ? "#f2f6fb" : "#1f2429"
  const muted = dark ? alpha("#f2f6fb", 0.62) : alpha("#1f2429", 0.6)
  const line = dark ? alpha("#ffffff", 0.12) : alpha("#0b1220", 0.1)
  const hover = dark ? alpha("#ffffff", 0.09) : alpha("#0b1220", 0.06)

  if (key === "content") {
    // The content canvas also has to say what a CARD on it looks like. A panel
    // that kept its theme colour on a recoloured canvas would float free of it;
    // one derived from the canvas stays part of the same material.
    return {
      "--content-bg": hex,
      "--content-ink": ink,
      "--content-ink-muted": muted,
      "--content-line": line,
      "--content-panel": dark ? shift(hex, 0.07) : shift(hex, 0.55),
    }
  }

  const p = key === "rail" ? "rail" : "appbar"
  return {
    [`--${p}-bg`]: hex,
    [`--${p}-ink`]: ink,
    [`--${p}-ink-muted`]: muted,
    [`--${p}-line`]: line,
    [`--${p}-hover`]: hover,
  }
}

/** Every custom property `applyAppearance` may set — the list it clears against. */
const ALL_TOKEN_NAMES: string[] = [
  ...(["rail", "appbar"] as const).flatMap((p) => [
    `--${p}-bg`,
    `--${p}-ink`,
    `--${p}-ink-muted`,
    `--${p}-line`,
    `--${p}-hover`,
  ]),
  "--content-bg",
  "--content-ink",
  "--content-ink-muted",
  "--content-line",
  "--content-panel",
]

/** Every custom property implied by an appearance, flattened for the bootstrap. */
export function appearanceTokens(a: Appearance): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of ["rail", "appbar", "content"] as SurfaceKey[]) {
    const hex = a.surfaces[key]
    const norm = hex ? normalizeHex(hex) : null
    if (norm) Object.assign(out, surfaceTokens(key, norm))
  }
  return out
}

/* ── Read / write ─────────────────────────────────────────────────────────── */

/**
 * The theme for someone who has never chosen one.
 *
 * This used to read `prefers-color-scheme` and hand back Light or Radial Dark
 * accordingly, which meant the product looked like a different product
 * depending on an OS setting nobody set for its sake. The house theme is now
 * unconditional; an explicit choice in Appearance settings still wins, which is
 * the whole point of having the picker.
 */
function defaultTheme(): Theme {
  return DEFAULTS.theme
}

export function getAppearance(): Appearance {
  if (typeof window === "undefined") return DEFAULTS
  let theme = defaultTheme()
  const surfaces: Appearance["surfaces"] = {}
  let collapseMode: CollapseMode = DEFAULTS.collapseMode

  try {
    const t = window.localStorage.getItem(THEME_KEY) as Theme | null
    if (t && THEMES.includes(t)) theme = t

    const raw = window.localStorage.getItem(APPEARANCE_KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Appearance>
      if (saved.surfaces && typeof saved.surfaces === "object") {
        for (const key of ["rail", "appbar", "content"] as SurfaceKey[]) {
          const v = saved.surfaces[key]
          const norm = typeof v === "string" ? normalizeHex(v) : null
          if (norm) surfaces[key] = norm
        }
      }
      if (saved.collapseMode === "icon" || saved.collapseMode === "offcanvas") {
        collapseMode = saved.collapseMode
      }
    }
  } catch {
    /* storage unavailable — the defaults are still a working appearance */
  }

  return { theme, surfaces, collapseMode }
}

/**
 * Put an appearance on the document.
 *
 * `persist` is false for live preview: the colour picker fires continuously
 * while a user drags, and none of that should reach storage until they let go.
 */
export function applyAppearance(a: Appearance, persist = true): void {
  if (typeof document === "undefined") return
  const root = document.documentElement

  root.classList.remove(...THEME_CLASSES)
  const classes = THEME_APPLIED[a.theme] ?? []
  if (classes.length) root.classList.add(...classes)

  // Clear every property this system can set before writing the new ones, or a
  // colour the user just reset would linger as a stale inline style.
  for (const prop of ALL_TOKEN_NAMES) root.style.removeProperty(prop)
  const tokens = appearanceTokens(a)
  for (const [prop, value] of Object.entries(tokens)) root.style.setProperty(prop, value)

  // Attribute selectors, not classes: `html[data-rail-custom]` out-specifies the
  // per-theme rail rules in globals.css without reaching for !important.
  for (const key of ["rail", "appbar", "content"] as SurfaceKey[]) {
    if (a.surfaces[key]) root.setAttribute(`data-${key}-custom`, "true")
    else root.removeAttribute(`data-${key}-custom`)
  }
  root.setAttribute("data-collapse-mode", a.collapseMode)

  if (!persist) return
  try {
    window.localStorage.setItem(THEME_KEY, a.theme)
    window.localStorage.setItem(APPEARANCE_KEY, JSON.stringify({ ...a, tokens, v: 1 }))
  } catch {
    /* applied either way; it just will not survive a reload */
  }
}

/**
 * Pre-paint bootstrap, injected in the root layout so the appearance is in place
 * on the first frame and nothing flashes.
 *
 * It replays the token map `applyAppearance` already computed — see the header
 * of this file for why it does no colour maths of its own.
 */
export const APPEARANCE_BOOTSTRAP_SCRIPT = `(function(){try{
var m=${JSON.stringify(THEME_APPLIED)},r=document.documentElement;
var t=localStorage.getItem('${THEME_KEY}');if(!t||!m[t]){t='${DEFAULTS.theme}';}
r.classList.remove(${THEME_CLASSES.map((c) => `'${c}'`).join(",")});
if(m[t].length)r.classList.add.apply(r.classList,m[t]);
var a=JSON.parse(localStorage.getItem('${APPEARANCE_KEY}')||'{}');
var k=a.tokens||{};for(var p in k)r.style.setProperty(p,k[p]);
var s=a.surfaces||{};['rail','appbar','content'].forEach(function(n){if(s[n])r.setAttribute('data-'+n+'-custom','true');});
r.setAttribute('data-collapse-mode',a.collapseMode==='icon'?'icon':'offcanvas');
}catch(e){}})();`
