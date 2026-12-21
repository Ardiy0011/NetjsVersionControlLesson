/* The app-detail dialog accents alternate between fixed navy and blue gradients
   by catalog position.

   Deliberately NOT configurable per application. These used to be free-text
   colour fields on the admin application form, which meant the marketing site's
   palette was whatever hex an administrator happened to type — app details could
   clash with the brand, and a typo produced an invalid gradient with no warning.
   Cycling by position guarantees the dialogs stay on-brand however many apps get
   added, and removes a decision nobody wanted to make.

   The ecosystem cards use a shared, restrained surface treatment; this palette
   remains limited to the app-detail dialog. */
const NAVY_ACCENT = ["#12315a", "#0b1f3a", "#050e1e"] as const;
const BLUE_ACCENT = ["#2f83f2", "#1f6fe0", "#1657c9"] as const;

export const ACCENTS = [NAVY_ACCENT, BLUE_ACCENT] as const;

/**
 * The three gradient stops for the app-detail dialog at `index`.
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
 * The app-detail dialog's accent gradient as an inline style.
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
