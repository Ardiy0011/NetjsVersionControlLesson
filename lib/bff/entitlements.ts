import "server-only"
import { createDecipheriv, createHmac, timingSafeEqual } from "node:crypto"

/**
 * Opens the subscription service's signed entitlement bundle.
 *
 * ── Why this lives here and not in the calling app ───────────────────────────
 * The subscription service returns entitlements as an AES-encrypted, HMAC-signed
 * blob. Reading it needs the same two keys the subscription service holds, and a
 * key is only a secret while it stays on a server. The apps that consume
 * entitlements (Siba HR, and every app after it) are browser bundles — anything
 * they hold is downloadable and readable, so a key handed to them would let
 * anyone decrypt any organization's bundle and, holding the signing key, FORGE
 * one to unlock modules they never paid for.
 *
 * So the portal opens the box on their behalf: this module runs server-side only
 * (`server-only` above makes importing it from a client component a build
 * error), and the route hands back nothing but the plain code list.
 *
 * ── The wire format ──────────────────────────────────────────────────────────
 * Mirrors EncryptionService.cs in the subscription service exactly. Every detail
 * below is load-bearing; a mismatch fails as "integrity verification failed"
 * rather than anything that points at the cause:
 *
 *   · Both keys are BASE64 of 32 raw bytes (AES-256 / HMAC-SHA256).
 *   · `encryptedData` is base64 of [16-byte IV][AES-256-CBC ciphertext, PKCS7].
 *     The IV is PREPENDED to the ciphertext, not sent separately.
 *   · `hash` is base64 of HMAC-SHA256 taken over the **base64 STRING** of
 *     encryptedData — its UTF-8 bytes — NOT over the decoded ciphertext bytes.
 *     This is the detail most likely to be got wrong.
 *   · The plaintext is JSON serialized with camelCase property names.
 */

/** Server-side only. Never prefix these NEXT_PUBLIC_ — that inlines them into the browser bundle. */
const ENCRYPTION_KEY = process.env.ENTITLEMENTS_ENCRYPTION_KEY ?? ""
const SIGNING_KEY = process.env.ENTITLEMENTS_SIGNING_KEY ?? ""

/** The decrypted payload. Field names match the C# EncryptionPayloadModel (camelCased on the wire). */
/**
 * A quota allowance. The period travels with the amount because "1,000 exports" is
 * meaningless without it.
 */
export interface CreditGrant {
  /** A number, or the literal string "unlimited". */
  amount: number | "unlimited"
  /** "BillingCycle" | "CalendarMonth" | "Daily" | "Never". */
  resetPeriod: string
}

/**
 * The decrypted bundle. Mirrors EncryptionPayloadModel in the subscription service.
 *
 * `version` is 2. Version 1 carried `entitlements` and nothing else; the typed
 * collections below were added in 2 and are absent from an older bundle, which is why
 * every one of them is optional here.
 *
 * The typed maps are keyed by FULL entitlement code and must be read by exact key —
 * never by the hierarchical prefix matching `entitlements` uses. A module-level grant
 * of "sibabi.core" must not answer a question about the limit "sibabi.core.datasources".
 */
export interface EntitlementPayload {
  organizationId?: string
  version?: number
  entitlements?: string[]
  /** Caps on countable resources. Value is a number, or the literal "unlimited". */
  limits?: Record<string, number | "unlimited">
  /** Per limit key: "BlockNew" | "ReadOnlyExcess" | "Archive". */
  limitPolicies?: Record<string, string>
  /** Allowances consumed per period. Advisory — nothing meters them yet. */
  credits?: Record<string, CreditGrant>
  /** Named tiers and settings, e.g. "sibabi.core.support": "gold". */
  config?: Record<string, string>
  applications?: string[]
  maxUsers?: number
  issuedAt?: string
  expiresAt?: string
}

export class EntitlementDecryptError extends Error {}

/** True when both keys are configured, so the route can answer 503 rather than throw. */
export function entitlementKeysConfigured(): boolean {
  return ENCRYPTION_KEY.length > 0 && SIGNING_KEY.length > 0
}

/**
 * Verifies the signature, then decrypts. Throws EntitlementDecryptError on any
 * failure — a bundle that doesn't verify is not a bundle we may act on.
 */
export function decryptEntitlements(encryptedData: string, hash: string): EntitlementPayload {
  if (!entitlementKeysConfigured()) {
    throw new EntitlementDecryptError(
      "ENTITLEMENTS_ENCRYPTION_KEY / ENTITLEMENTS_SIGNING_KEY are not set on the portal.",
    )
  }
  if (!encryptedData || !hash) {
    throw new EntitlementDecryptError("The bundle was missing its payload or signature.")
  }

  // ── 1. Integrity first, always ────────────────────────────────────────────
  // Verifying before decrypting means malformed or tampered input never reaches
  // the cipher. Note the HMAC covers the base64 TEXT, matching CreateSignatureAsync.
  const expected = createHmac("sha256", Buffer.from(SIGNING_KEY, "base64"))
    .update(Buffer.from(encryptedData, "utf8"))
    .digest()
  const provided = Buffer.from(hash, "base64")

  // Length check first: timingSafeEqual throws on a length mismatch.
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    throw new EntitlementDecryptError("Data integrity verification failed.")
  }

  // ── 2. Decrypt ────────────────────────────────────────────────────────────
  let json: string
  try {
    const blob = Buffer.from(encryptedData, "base64")
    const iv = blob.subarray(0, 16)
    const ciphertext = blob.subarray(16)

    const decipher = createDecipheriv("aes-256-cbc", Buffer.from(ENCRYPTION_KEY, "base64"), iv)
    decipher.setAutoPadding(true) // PKCS7, matching the C# side
    json = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8")
  } catch {
    throw new EntitlementDecryptError("The entitlement bundle could not be decrypted.")
  }

  let payload: EntitlementPayload
  try {
    payload = JSON.parse(json) as EntitlementPayload
  } catch {
    throw new EntitlementDecryptError("The decrypted entitlement payload was not valid JSON.")
  }

  // ── 3. Expiry ─────────────────────────────────────────────────────────────
  // The bundle is valid 24h. Honouring it here is what stops a captured bundle
  // being replayed indefinitely after a subscription lapses.
  if (payload.expiresAt) {
    const expiresAt = Date.parse(payload.expiresAt)
    if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
      throw new EntitlementDecryptError("The entitlement bundle has expired.")
    }
  }

  return payload
}
