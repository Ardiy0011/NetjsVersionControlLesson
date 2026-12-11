/* The house palette for landing cards: three fixed brand accents, cycled by the
   card's position, so a carousel always reads purple → navy → blue → purple → …

   Deliberately NOT configurable per application. These used to be three free-text
   colour fields on the admin application form, which meant the marketing site's
   palette was whatever hex an administrator happened to type — cards could clash
   with the brand and with each other, and a typo produced an invalid gradient
   with no warning. Cycling by position guarantees the carousel stays on-brand
   however many apps get added, and removes a decision nobody wanted to make.

   Single source of truth: the carousel card and its detail dialog both read from
   here, so an app's dialog can never open in a different colour than its card. */
const PURPLE_ACCENT = ["#7c3aed", "#6d28d9", "#5b21b6"] as const;
const NAVY_ACCENT = ["#12315a", "#0b1f3a", "#050e1e"] as const;
const BLUE_ACCENT = ["#2f83f2", "#1f6fe0", "#1657c9"] as const;

export const ACCENTS = [PURPLE_ACCENT, NAVY_ACCENT, BLUE_ACCENT] as const;

/**
 * The three gradient stops for the card at `index`.
 *
 * Guards the index rather than trusting it: a caller that can't locate an app
 * (e.g. `findIndex` returning -1) would otherwise produce a negative modulo and
 * an undefined lookup, crashing on destructure. Falling back to the first accent
 * shows the wrong colour at worst, which beats taking the page down.
 */
export function accentColorsForIndex(index: number) {
  const safe = Number.isFinite(index) && index >= 0 ? Math.floor(index) : 0;
  const [from, via, to] = ACCENTS[safe % ACCENTS.length];
  return { from, via, to };
}

/**
 * The card's accent gradient as an inline style.
 *
 * Inline rather than a Tailwind class because Tailwind can only generate
 * arbitrary values it can see at build time, and these stops are composed at
 * runtime from the card's position.
 */
export function accentStyleForIndex(index: number) {
  const { from, via, to } = accentColorsForIndex(index);

  return {
    backgroundImage: `linear-gradient(135deg, ${from}, ${via}, ${to})`,
  };
}
