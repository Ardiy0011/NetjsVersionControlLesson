/**
 * Legal document metadata — the single client-side source of truth for which
 * versions are current. Keep in sync with the Subscription service's
 * LegalVersions (the server is authoritative for whether consent is required;
 * bumping a version there forces every user to re-accept).
 */
export const LEGAL_VERSIONS = {
  terms: { version: "1.0", effectiveDate: "17 July 2026" },
  privacy: { version: "1.0", effectiveDate: "17 July 2026" },
} as const

export type LegalDocumentType = "terms" | "privacy"

export const LEGAL_META = {
  operator: "Siba Technologies",
  product: "Siba Apps",
  contactEmail: "privacy@bictechnologies.com",
  supportEmail: "support@bictechnologies.com",
  address: "Accra, Ghana",
  /** Ghana's supervisory authority under the Data Protection Act, 2012 (Act 843). */
  regulator: "Data Protection Commission of Ghana",
  regulatorUrl: "https://www.dataprotection.org.gh",
} as const
