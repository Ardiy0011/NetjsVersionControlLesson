import { InvoiceStatus, InvoiceType, PaymentMethod, type Invoice } from "@/types/invoice"

/**
 * How an invoice's status reads on screen — labels, tone, and the questions the
 * UI actually asks of it ("is this still owed?", "can they pay it now?").
 *
 * ONE module for all of it, because the previous arrangement was two
 * hand-maintained `switch` statements — one in the invoices table, one in the
 * detail modal — plus ad-hoc comparisons in the billing tiles. Three places
 * spelling out the same mapping is what let a wrong enum survive: nothing
 * disagreed with anything, because nothing was shared.
 */

/**
 * OVERDUE IS DERIVED, NOT STORED. The service has no `Overdue` member — an
 * invoice is overdue when it is still awaiting payment and its due date has
 * passed. The old UI enum invented one, which is how it ended up mapped onto the
 * service's `Failed`.
 */
export function isInvoiceOverdue(invoice: Invoice): boolean {
  if (invoice.status !== InvoiceStatus.Pending) return false
  const due = Date.parse(invoice.dueDate)
  return Number.isFinite(due) && due < Date.now()
}

/** Still owed — it belongs in "next payment" and in the open-balance total. */
export function isInvoiceOpen(invoice: Invoice): boolean {
  return invoice.status === InvoiceStatus.Pending || invoice.status === InvoiceStatus.Failed
}

/**
 * Can the customer pay it right now? Same set as open: a failed automated charge
 * is precisely the case that needs a manual retry. `PendingVerification` is
 * excluded on purpose — the money is already claimed and an admin is looking at
 * it, so offering to pay again invites a double payment.
 */
export const isInvoicePayable = isInvoiceOpen

/** In an admin's hands, not the customer's — say so rather than implying paid. */
export function isInvoiceAwaitingVerification(invoice: Invoice): boolean {
  return invoice.status === InvoiceStatus.PendingVerification
}

const LABEL: Record<InvoiceStatus, string> = {
  [InvoiceStatus.Pending]: "Pending",
  [InvoiceStatus.PendingVerification]: "Awaiting verification",
  [InvoiceStatus.Paid]: "Paid",
  [InvoiceStatus.Failed]: "Payment failed",
  [InvoiceStatus.Disputed]: "Disputed",
  [InvoiceStatus.Refunded]: "Refunded",
  [InvoiceStatus.Cancelled]: "Cancelled",
}

/**
 * Semantic status tokens, not raw palette steps. The old badges were
 * `bg-green-100 text-green-800` — light-mode pairs that sat awkwardly pale on
 * the dark billing surface. These follow the rest of the app (success / warning
 * / alert at a 10% tint) and so they theme with it.
 */
const TONE: Record<InvoiceStatus, string> = {
  [InvoiceStatus.Pending]: "bg-warning/10 text-warning",
  [InvoiceStatus.PendingVerification]: "bg-warning/10 text-warning",
  [InvoiceStatus.Paid]: "bg-success/10 text-success",
  [InvoiceStatus.Failed]: "bg-alert/10 text-alert",
  [InvoiceStatus.Disputed]: "bg-alert/10 text-alert",
  [InvoiceStatus.Refunded]: "bg-surface-high text-ink-muted",
  [InvoiceStatus.Cancelled]: "bg-surface-high text-ink-muted",
}

const UNKNOWN_LABEL = "Unknown"
const UNKNOWN_TONE = "bg-surface-high text-ink-muted"

/**
 * Both take the whole invoice, not just the status, so "Overdue" can be told
 * from "Pending" — that distinction lives in the due date.
 *
 * A status the service has added since this enum was mirrored falls through to
 * "Unknown" rather than to a confident wrong word.
 */
export function invoiceStatusLabel(invoice: Invoice): string {
  if (isInvoiceOverdue(invoice)) return "Overdue"
  return LABEL[invoice.status] ?? UNKNOWN_LABEL
}

export function invoiceStatusTone(invoice: Invoice): string {
  if (isInvoiceOverdue(invoice)) return "bg-alert/10 text-alert"
  return TONE[invoice.status] ?? UNKNOWN_TONE
}

/** The filter options offered above the invoices table, and what each matches. */
export const INVOICE_FILTERS: { value: string; label: string; match: (i: Invoice) => boolean }[] = [
  { value: "all", label: "All", match: () => true },
  {
    value: "pending",
    label: "Pending",
    match: (i) => i.status === InvoiceStatus.Pending && !isInvoiceOverdue(i),
  },
  { value: "overdue", label: "Overdue", match: isInvoiceOverdue },
  { value: "paid", label: "Paid", match: (i) => i.status === InvoiceStatus.Paid },
  { value: "failed", label: "Failed", match: (i) => i.status === InvoiceStatus.Failed },
  { value: "cancelled", label: "Cancelled", match: (i) => i.status === InvoiceStatus.Cancelled },
]

/**
 * WHAT the invoice is for, which is not the same question as what state it is
 * in — and the one Billing was silent about.
 *
 * A renewal invoice and a first-purchase invoice are identical rows: same plan
 * name, same amount, same "Pending". So a customer whose term had lapsed saw an
 * open invoice that looked exactly like the one they paid when they first
 * signed up, with nothing anywhere on the page saying "this is a renewal". Say
 * it.
 *
 * `Standard` and `Subscription` carry no useful distinction for a customer, so
 * they get no chip — a label on every row is a label nobody reads.
 */
const INVOICE_TYPE_LABEL: Partial<Record<InvoiceType, string>> = {
  [InvoiceType.Renewal]: "Renewal",
  [InvoiceType.Trial]: "Trial",
  [InvoiceType.Upgrade]: "Upgrade",
}

export function invoiceTypeLabel(invoice: Invoice): string | null {
  return INVOICE_TYPE_LABEL[invoice.invoiceType] ?? null
}

export function isRenewalInvoice(invoice: Invoice): boolean {
  return invoice.invoiceType === InvoiceType.Renewal
}

const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  [PaymentMethod.Automated]: "Card / mobile money",
  [PaymentMethod.Manual]: "Manual payment",
  [PaymentMethod.BankTransfer]: "Bank transfer",
  [PaymentMethod.WireTransfer]: "Wire transfer",
  [PaymentMethod.Check]: "Cheque",
  [PaymentMethod.Other]: "Other",
}

export function paymentMethodLabel(method: PaymentMethod): string {
  return PAYMENT_METHOD_LABEL[method] ?? "—"
}
