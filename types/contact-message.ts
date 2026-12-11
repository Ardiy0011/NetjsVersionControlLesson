// Shared types for the public-enquiry inbox.
//
// Mirrors ContactMessageReadDto / ContactMessageStatusDto on the subscription
// service. Enquiries arrive from the landing page's Contact Us form and the FAQ
// "Ask a Question" popover; `source` is what tells the two apart.
import { BaseEntity } from "./base-entity";

/** Triage state — numeric values must match ContactMessageStatus on the backend. */
export enum ContactMessageStatus {
  New = 1,
  Read = 2,
  Responded = 3,
  Archived = 4,
}

export const CONTACT_STATUS_LABELS: Record<ContactMessageStatus, string> = {
  [ContactMessageStatus.New]: "New",
  [ContactMessageStatus.Read]: "Read",
  [ContactMessageStatus.Responded]: "Responded",
  [ContactMessageStatus.Archived]: "Archived",
};

export interface ContactMessage extends BaseEntity {
  name: string;
  email: string;
  phone?: string | null;
  message: string;
  /** Which form it came from — "contact-section" or "ask-tooltip". */
  source?: string | null;
  status: ContactMessageStatus;
  /** What the admin did about it, recorded at triage time. */
  responseNotes?: string | null;
  receivedAt: string;
  /** Kept for triage only — attacker-controlled, never used for authorization. */
  ipAddress?: string | null;
  userAgent?: string | null;
}

/** Body of PUT /api/ContactMessage/{id}/status. */
export type ContactMessageStatusUpdate = {
  status: ContactMessageStatus;
  responseNotes?: string | null;
};
