/**
 * Money rendering — ONE implementation, used by every currency formatter in the
 * app.
 *
 * The app is supposed to show the SYMBOL (GH₵), and it was showing the CODE
 * (GHS) everywhere. Three separate formatters had grown up independently and all
 * three got it wrong in their own way:
 *
 *   · `money()`       — pasted the code in front:  `GHS 1,234`
 *   · `payMoney()`    — pasted the code in front:  `GHS 1,234.00`
 *   · `formatCurrency()` — used Intl, but with the `en-US` locale, whose default
 *     `currencyDisplay: "symbol"` resolves GHS to the literal string "GHS".
 *     Looking correct and being correct are different things here: Intl was
 *     doing exactly what it was asked, and what it was asked was wrong.
 *
 * `currencyDisplay: "narrowSymbol"` is the fix, and it is locale-independent —
 * en-US yields GH₵1,234.50 just as en-GH does. It is also general: USD renders
 * $, EUR €, NGN ₦. A hand-written GHS→GH₵ lookup would have solved today's
 * complaint and quietly reintroduced the bug for the next currency added to the
 * catalogue.
 */

/** Locale for grouping and decimal marks. Fixed, so output is predictable. */
const LOCALE = "en-US"

/**
 * Format an amount with its currency SYMBOL.
 *
 * Falls back through `symbol` and then the plain code, so an unknown or
 * malformed currency degrades to something readable instead of throwing —
 * `Intl.NumberFormat` throws a RangeError on an invalid code, and a crashed
 * price is worse than an ugly one.
 */
export function formatMoney(
  amount: number,
  currency = "GHS",
  options: { minimumFractionDigits?: number; maximumFractionDigits?: number } = {},
): string {
  const value = Number(amount) || 0
  const { minimumFractionDigits = 2, maximumFractionDigits = 2 } = options

  for (const currencyDisplay of ["narrowSymbol", "symbol"] as const) {
    try {
      return new Intl.NumberFormat(LOCALE, {
        style: "currency",
        currency,
        currencyDisplay,
        minimumFractionDigits,
        maximumFractionDigits,
      }).format(value)
    } catch {
      // Try the next display mode; `narrowSymbol` is ES2020 and a very old
      // runtime may reject the option itself rather than the currency.
    }
  }

  return `${currency} ${value.toLocaleString(LOCALE, {
    minimumFractionDigits,
    maximumFractionDigits,
  })}`
}

/**
 * Just the symbol for a currency — for the rare spot that needs it apart from an
 * amount (a column header, an input adornment).
 */
export function currencySymbol(currency = "GHS"): string {
  try {
    return (
      new Intl.NumberFormat(LOCALE, {
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
      })
        .formatToParts(0)
        .find((part) => part.type === "currency")?.value ?? currency
    )
  } catch {
    return currency
  }
}
