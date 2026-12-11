"use client"

import { useEffect, useState } from "react"

/**
 * Card interaction templates — how the app cards (My Apps / App Store) react to
 * hover. The user picks one at /apps/settings/card-styles; the choice persists
 * in localStorage and applies everywhere AppCard renders. Colours and patterns
 * never change between templates — only the interaction.
 */

export type CardStyleId = "lift" | "tilt" | "glow" | "sweep" | "zoom" | "press"

export interface CardStyle {
  id: CardStyleId
  /** 1-based position shown on the chooser page. */
  order: number
  name: string
  description: string
  className: string
}

export const CARD_STYLES: CardStyle[] = [
  {
    id: "lift",
    order: 1,
    name: "Classic lift",
    description: "The standard elevated card — rises with a soft shadow on hover.",
    className: "card-fx-lift",
  },
  {
    id: "tilt",
    order: 2,
    name: "Tilt frame",
    description: "The original — lifts while a light-blue outer frame tips to the right.",
    className: "card-fx-tilt",
  },
  {
    id: "glow",
    order: 3,
    name: "Glow ring",
    description: "Stays put; the edge lights up with a soft signature-blue halo.",
    className: "card-fx-glow",
  },
  {
    id: "sweep",
    order: 4,
    name: "Sheen sweep",
    description: "A light band sweeps across the card with a gentle rise.",
    className: "card-fx-sweep",
  },
  {
    id: "zoom",
    order: 5,
    name: "Media zoom",
    description: "The card grows a touch while its image band zooms in.",
    className: "card-fx-zoom",
  },
  {
    id: "press",
    order: 6,
    name: "Tonal press",
    description: "Flat and quiet — a tonal background shift, dipping when pressed.",
    className: "card-fx-press",
  },
]

const KEY = "siba-card-style"
const EVENT = "siba:card-style-changed"

/** The shipped original stays the default — choosing a template is opt-in. */
export const DEFAULT_CARD_STYLE: CardStyleId = "tilt"

const isCardStyleId = (v: unknown): v is CardStyleId =>
  CARD_STYLES.some((s) => s.id === v)

export function getCardStyleId(): CardStyleId {
  if (typeof window === "undefined") return DEFAULT_CARD_STYLE
  try {
    const v = window.localStorage.getItem(KEY)
    return isCardStyleId(v) ? v : DEFAULT_CARD_STYLE
  } catch {
    return DEFAULT_CARD_STYLE
  }
}

export function setCardStyleId(id: CardStyleId): void {
  try {
    window.localStorage.setItem(KEY, id)
  } catch {
    /* private mode — the choice just won't persist */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: id }))
}

export function cardFxClass(id: CardStyleId): string {
  return CARD_STYLES.find((s) => s.id === id)?.className ?? "card-fx-tilt"
}

/** The current card style, live — re-renders when any tab/page changes it. */
export function useCardStyle(): CardStyleId {
  // Start from the default on both server and first client render, then sync
  // after mount — keeps SSR hydration stable.
  const [id, setId] = useState<CardStyleId>(DEFAULT_CARD_STYLE)

  useEffect(() => {
    setId(getCardStyleId())
    const onLocal = () => setId(getCardStyleId())
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setId(getCardStyleId())
    }
    window.addEventListener(EVENT, onLocal)
    window.addEventListener("storage", onStorage)
    return () => {
      window.removeEventListener(EVENT, onLocal)
      window.removeEventListener("storage", onStorage)
    }
  }, [])

  return id
}
