"use client"

import type { ForwardRefExoticComponent, RefAttributes } from "react"
import {
  ActivityIcon,
  FileTextIcon,
  FolderIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  ServerIcon,
  SettingsIcon,
  ShieldCheckIcon,
  ShieldUserIcon,
  UserIcon,
  UsersIcon,
} from "@animateicons/react/lucide"
import type { IconHandle } from "@animateicons/react"

/**
 * Animated counterparts to the static icons in `./icons`.
 *
 * Keyed by the SAME identifiers, so a nav row opts in purely by naming an icon
 * that happens to live here — nothing in the sidebar config changes. Anything
 * absent falls back to the plain Tabler glyph, which is what the three gaps at
 * the bottom of this file rely on.
 *
 * Each plays once on hover of its ROW, not of the glyph itself — see the handler
 * in components/nav-main.tsx for why that distinction matters.
 *
 * These are strictly client-side (the library ships its own motion runtime and
 * is marked "use client"), which is why they are a separate module from
 * `./icons` — that one is imported from places that render on the server.
 */

/**
 * The slice of each icon's props we actually use. The library's own props are
 * wider (duration, isAnimated, color, every div attribute); narrowing here keeps
 * call sites honest and lets `getAnimatedIcon` return one type.
 *
 * `size` is a NUMBER, not a class. These render a <div> wrapping the <svg>, so
 * the sidebar's `[&>svg]:size-5` never reaches the glyph — the caller must pass
 * the pixel size that matches its neighbours.
 */
export type AnimatedIcon = ForwardRefExoticComponent<
  { size?: number; className?: string } & RefAttributes<IconHandle>
>

/**
 * Every identifier here has a twin whose MEANING survives the swap. That was the
 * filter, not "does an animated icon vaguely resemble the old one" — an icon
 * that moves but says the wrong thing is a worse row than a still one that reads
 * correctly. Three rail icons have no faithful twin in the library and keep
 * their Tabler glyph on purpose; they are listed at the foot of this file.
 */
export const animatedIconMap: Record<string, AnimatedIcon> = {
  // My Apps. Panels rather than Tabler's gauge — different drawing, same "here
  // is everything at a glance".
  dashboard: LayoutDashboardIcon,
  folder: FolderIcon,
  // Service health. The pulse line, as before.
  activity: ActivityIcon,
  // Subscriptions — a list with its detail marks.
  "list-details": ListChecksIcon,
  // Billing. A document, faithful to Tabler's IconReport. Deliberately NOT a
  // receipt or a card: the identifier is the generic "report", and the day a
  // second row uses it, a payment glyph would be wrong on that row.
  report: FileTextIcon,
  users: UsersIcon,
  settings: SettingsIcon,
  "user-circle": UserIcon,
  "file-description": FileTextIcon,
  // Tenant provisioning. The library has no database cylinder; a server is the
  // nearest true thing, and this row IS about standing infrastructure up.
  database: ServerIcon,
  // Privacy Policy. Shield-with-a-tick rather than shield-with-a-padlock —
  // "protected" either way.
  "shield-lock": ShieldCheckIcon,
  // Platform admin. A shield with a person in it: the operator, not the lock —
  // this rail row is the way in to the console, not a warning about it.
  "shield-user": ShieldUserIcon,
}

/**
 * DELIBERATELY NOT ANIMATED, because no honest twin exists:
 *
 *   · `building`       Organization. The library offers only House and Store,
 *                      and neither means "your company's record". A home glyph
 *                      on the company page is worse than a still one.
 *   · `help`           Help Center and Request an app. No help/question mark
 *                      in the set at all.
 *   · `circle-dashed`  The ghost row's fallback. Its whole job is to read as
 *                      "just passing through", and motion is what the permanent
 *                      rows use — animating it would say the opposite.
 *
 * Add them here the moment the library ships a faithful glyph.
 */

/** The animated icon for an identifier, or undefined to fall back to Tabler. */
export function getAnimatedIcon(iconName: string): AnimatedIcon | undefined {
  return animatedIconMap[iconName]
}

export type { IconHandle }
