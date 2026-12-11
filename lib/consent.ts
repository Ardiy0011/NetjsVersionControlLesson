"use client"

import { storage } from "@sibaui/core"
import { SUB as SUB_PROXY } from "@/services/service"

export type LegalVersion = { type: "terms" | "privacy"; version: string; effectiveDate: string }

export type ConsentStatus = {
  requiresConsent: boolean
  requiredVersions: LegalVersion[]
  accepted: { documentType: string; documentVersion: string; agreedAt: string }[]
}

/**
 * Local memory of a satisfied consent check, keyed PER USER in localStorage.
 *
 * Consent is an account-level fact: one acceptance covers every organization
 * the user creates or joins afterwards, and it must survive logout — the gate
 * must never re-ask the same person because they signed back in or switched
 * into a new organization. Per-user keys keep a different account in the same
 * browser gated. The SERVER stays authoritative: a fresh browser (or a legal
 * version bump, which changes the server's answer) still round-trips.
 */
const CACHE_PREFIX = "consent-ok:"
/** Legacy session-scoped key from before the per-user cache. */
const LEGACY_SESSION_KEY = "consent-ok"

const base = () => SUB_PROXY

function authHeader(): Record<string, string> {
  const t = storage.getJsonSession("oau") as { token?: string } | undefined
  return t?.token ? { Authorization: `Bearer ${t.token}` } : {}
}

/** The signed-in user's id from the client-side user record. */
function currentUserId(): string | null {
  try {
    const u = storage.getJsonSession("user") as { id?: string } | null
    return u?.id ?? null
  } catch {
    return null
  }
}

export function isConsentCachedOk(): boolean {
  try {
    const id = currentUserId()
    if (id && window.localStorage.getItem(`${CACHE_PREFIX}${id}`) === "1") return true
    // Legacy same-session pass (pre-per-user cache).
    return !!storage.getJsonSession(LEGACY_SESSION_KEY)
  } catch {
    return false
  }
}

export function cacheConsentOk() {
  try {
    const id = currentUserId()
    if (id) window.localStorage.setItem(`${CACHE_PREFIX}${id}`, "1")
    // Session marker still set so the pass holds even before the user record
    // lands in sessionStorage.
    storage.setJsonSession(LEGACY_SESSION_KEY, { ok: true })
  } catch {
    /* non-fatal */
  }
}

export function clearConsentCache() {
  try {
    // Only the session marker — the per-user acceptance is durable BY DESIGN
    // (an account's acceptance outlives its sessions).
    if (typeof window !== "undefined") window.sessionStorage.removeItem(LEGACY_SESSION_KEY)
  } catch {
    /* non-fatal */
  }
}

/** Ask the server whether the caller must accept the current documents. */
export async function fetchConsentStatus(): Promise<ConsentStatus | null> {
  try {
    const res = await fetch(`${base()}api/legal/consent/status`, {
      headers: { "Content-Type": "application/json", ...authHeader() },
    })
    if (!res.ok) return null
    const json = await res.json()
    return json?.state ? (json.data as ConsentStatus) : null
  } catch {
    return null
  }
}

/* ── Form-time consent ──────────────────────────────────────────────────────
 *
 * Acceptance is now collected by a checkbox at the bottom of the signup /
 * registration forms (the industry-standard placement) instead of an
 * interstitial gate after sign-in. But it can only be RECORDED against a
 * session, and signup finishes signed OUT — so the tick is stashed locally and
 * posted at the user's first sign-in.
 */

const PENDING_PREFIX = "consent-pending:"

/** Remember that this person ticked the agreement box while signed out. */
export function savePendingConsent(userName?: string | null): void {
  try {
    if (userName) window.localStorage.setItem(`${PENDING_PREFIX}${userName}`, String(Date.now()))
  } catch {
    /* private mode — the acceptance just won't carry to the first sign-in */
  }
}

function takePendingConsent(userName?: string | null): boolean {
  try {
    if (!userName) return false
    const key = `${PENDING_PREFIX}${userName}`
    const hit = window.localStorage.getItem(key) !== null
    if (hit) window.localStorage.removeItem(key)
    return hit
  } catch {
    return false
  }
}

/**
 * Post the acceptance this user already gave on a form. Safe to call after
 * every sign-in: it no-ops unless the server actually wants consent AND this
 * user ticked the box, and it never blocks or surfaces errors — the worst case
 * is that it retries on the next sign-in.
 */
export async function settlePendingConsent(userName?: string | null): Promise<void> {
  if (!takePendingConsent(userName)) return
  try {
    const status = await fetchConsentStatus()
    if (!status?.requiresConsent) return
    const versionOf = (t: "terms" | "privacy") =>
      status.requiredVersions?.find((v) => v.type === t)?.version ?? "1.0"
    const err = await acceptConsent({
      termsVersion: versionOf("terms"),
      privacyVersion: versionOf("privacy"),
    })
    // Couldn't reach the service — put the tick back so the next sign-in retries.
    if (err) savePendingConsent(userName)
  } catch {
    savePendingConsent(userName)
  }
}

/** Record acceptance of both documents. Returns an error message, or null on success. */
export async function acceptConsent(versions: {
  termsVersion: string
  privacyVersion: string
}): Promise<string | null> {
  try {
    const res = await fetch(`${base()}api/legal/consent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify({
        acceptedTerms: true,
        acceptedPrivacy: true,
        termsVersion: versions.termsVersion,
        privacyVersion: versions.privacyVersion,
      }),
    })
    const json = await res.json().catch(() => null)
    if (json?.state) {
      cacheConsentOk()
      return null
    }
    return json?.message ?? "We couldn't record your acceptance. Please try again."
  } catch {
    return "We couldn't reach the server. Please check your connection and try again."
  }
}
