import { BaseEntity } from "./base-entity";

/**
 * These three enums are WIRE CONTRACTS. The service serializes them as ints, so
 * a value that is off by one here does not fail — it silently renders the wrong
 * word. All three had drifted, each in the same way: a member the backend does
 * not have (`Unknown = 0`, `Overdue`) was invented at the front, shifting every
 * real member down by one.
 *
 * What that produced, before the fix: a PAID invoice (backend 3) rendered as
 * "Cancelled" (old UI 3), and — worse, because it reads as reassurance — an
 * invoice merely AWAITING VERIFICATION (backend 2) rendered as "Paid" (old UI 2).
 *
 * Mirrored from SibaSaaS.Subscription.Service/Data/Enums/*.cs. If you add a
 * member, add it there first and copy the number; never renumber to make room.
 */

/** Mirrors backend `InvoiceStatus`. No `Unknown`, and no `Overdue` — see below. */
export enum InvoiceStatus {
  /** Invoice generated, awaiting payment. */
  Pending = 1,
  /** Manual payment claimed, awaiting admin verification. NOT paid. */
  PendingVerification = 2,
  /** Payment confirmed, automated or manually verified. */
  Paid = 3,
  /** Automated payment failed. */
  Failed = 4,
  /** Payment under review or dispute. */
  Disputed = 5,
  Refunded = 6,
  /** Cancelled before payment. */
  Cancelled = 7
}

/** Mirrors backend `InvoiceType`. */
export enum InvoiceType {
  Standard = 1,
  Trial = 2,
  Subscription = 3,
  Renewal = 4,
  Upgrade = 5
}

/**
 * Mirrors backend `PaymentMethod` — how the payment was taken, not which card
 * brand. The old list (CreditCard/Cash/…) was a different vocabulary entirely,
 * so every method displayed was the wrong one.
 */
export enum PaymentMethod {
  /** Taken by the gateway. */
  Automated = 1,
  /** Recorded by hand, then verified by an admin. */
  Manual = 2,
  BankTransfer = 3,
  WireTransfer = 4,
  Check = 5,
  Other = 6
}

/**
 * Invoice item details
 */
export interface InvoiceItem {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  taxRate?: number;
  taxAmount?: number;
}

/**
 * Invoice entity that matches the backend Invoice model
 */
export interface Invoice extends BaseEntity {
  // Basic invoice information
  invoiceNumber: string;
  organizationId: string;
  organizationName: string;
  
  // Invoice financial details
  amount: number;
  dueDate: string;
  status: InvoiceStatus;
  invoiceType: InvoiceType;
  currencyId: string;
  
  // Subscription details
  subscriptionPeriod: number; // in months
  organizationSubscriptionId: string;
  subscriptionPlanName: string;
  
  // Payment tracking
  paymentMethodType: PaymentMethod;
  paymentDate?: string | null;
  expectedPaymentDate?: string | null;
  paymentReference?: string | null;
  manualPaymentReference?: string | null;
  paymentRecordedBy?: string | null;
  paymentVerificationDate?: string | null;
  paymentInstructions?: string | null;
  
  // Additional fields for UI display
  items?: InvoiceItem[];
  currency?: string;
}