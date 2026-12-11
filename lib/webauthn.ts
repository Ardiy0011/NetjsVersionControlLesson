"use client"

import { ROUTES } from "@/services/service"
import { AUTH as AUTH_PROXY } from "@/services/service"

/**
 * WebAuthn (passkey) client — wraps the auth service's Fido2 endpoints.
 *
 * Sign-in:   options come from api/AuthN/authenticate/options (anonymous, via
 *            the proxy); the assertion completes through the BFF
 *            (/api/auth/passkey) so tokens land in httpOnly cookies.
 * Enrolment: register/options + register/complete via the proxy (signed in).
 *
 * Fido2NetLib serializes byte fields as base64url strings; the browser API
 * wants ArrayBuffers — the helpers below translate both ways.
 */

const AUTH = () => AUTH_PROXY

export function isWebAuthnSupported(): boolean {
  return typeof window !== "undefined" && !!window.PublicKeyCredential && !!navigator.credentials
}

function b64urlToBuffer(v: string): ArrayBuffer {
  const norm = v.replace(/-/g, "+").replace(/_/g, "/")
  const padded = norm.padEnd(norm.length + ((4 - (norm.length % 4)) % 4), "=")
  const bin = atob(padded)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes.buffer
}

function bufferToB64url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let bin = ""
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

/* Fido2NetLib serializes its enums as NUMBERS ("type": 0, "attestation": 0,
 * "userVerification": 1) while the browser API requires the WebAuthn string
 * enums — normalize both shapes. Orders follow the Fido2NetLib enum
 * declarations. */
const UV_NAMES = ["required", "preferred", "discouraged"] as const
const ATTACH_NAMES = ["platform", "cross-platform"] as const
const ATTEST_NAMES = ["none", "indirect", "direct", "enterprise"] as const

function normUserVerification(v: unknown): UserVerificationRequirement {
  if (typeof v === "string" && (UV_NAMES as readonly string[]).includes(v))
    return v as UserVerificationRequirement
  return (UV_NAMES[Number(v)] ?? "preferred") as UserVerificationRequirement
}

function normAttachment(v: unknown): AuthenticatorAttachment | undefined {
  if (typeof v === "string" && (ATTACH_NAMES as readonly string[]).includes(v))
    return v as AuthenticatorAttachment
  return ATTACH_NAMES[Number(v)] as AuthenticatorAttachment | undefined
}

function normAttestation(v: unknown): AttestationConveyancePreference {
  if (typeof v === "string" && (ATTEST_NAMES as readonly string[]).includes(v))
    return v as AttestationConveyancePreference
  return (ATTEST_NAMES[Number(v)] ?? "none") as AttestationConveyancePreference
}

function normPubKeyParams(v: unknown): PublicKeyCredentialParameters[] {
  const list = Array.isArray(v) ? v : []
  const mapped = list
    .map((p) => ({ type: "public-key" as const, alg: Number(p?.alg) }))
    .filter((p) => Number.isFinite(p.alg))
  return mapped.length ? mapped : [
    { type: "public-key", alg: -7 },
    { type: "public-key", alg: -257 },
  ]
}

/* ── Sign-in ────────────────────────────────────────────────────────────── */

/**
 * Full passkey sign-in ceremony. Returns the signed-in user, or an error
 * message. `username` narrows the allowed credentials (recommended).
 */
export async function passkeySignIn(
  username?: string,
): Promise<{ user?: unknown; error?: string }> {
  if (!isWebAuthnSupported()) {
    return { error: "Your browser doesn't support passkeys — use your password instead." }
  }

  // 1 · Assertion options from the auth service.
  let options: Record<string, unknown>
  try {
    const res = await fetch(`${AUTH()}AuthN/authenticate/options`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(username ? { username } : {}),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !json?.data) {
      return { error: json?.message ?? "We couldn't start passkey sign-in." }
    }
    options = json.data as Record<string, unknown>
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }

  if (!options.challenge) {
    return { error: "No passkey is registered for this account yet." }
  }

  // 2 · Browser ceremony.
  let credential: PublicKeyCredential | null
  try {
    const allow = ((options.allowCredentials as { id: string; type: string }[]) ?? []).map(
      (c) => ({
        id: b64urlToBuffer(c.id),
        type: "public-key" as const,
      }),
    )
    credential = (await navigator.credentials.get({
      publicKey: {
        challenge: b64urlToBuffer(String(options.challenge)),
        timeout: (options.timeout as number) ?? 60000,
        rpId: (options.rpId as string) || undefined,
        allowCredentials: allow.length ? allow : undefined,
        userVerification: normUserVerification(options.userVerification),
      },
    })) as PublicKeyCredential | null
  } catch (err) {
    const cancelled = err instanceof DOMException && err.name === "NotAllowedError"
    return { error: cancelled ? "Passkey sign-in was cancelled." : "Passkey sign-in failed." }
  }
  if (!credential) return { error: "Passkey sign-in was cancelled." }

  // 3 · Complete through the BFF (cookies stay httpOnly).
  const assertion = credential.response as AuthenticatorAssertionResponse
  try {
    const res = await fetch(ROUTES.passkey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: username ?? null,
        credentialResponse: {
          id: credential.id,
          rawId: bufferToB64url(credential.rawId),
          type: credential.type,
          response: {
            authenticatorData: bufferToB64url(assertion.authenticatorData),
            clientDataJSON: bufferToB64url(assertion.clientDataJSON),
            signature: bufferToB64url(assertion.signature),
            userHandle: assertion.userHandle ? bufferToB64url(assertion.userHandle) : null,
          },
        },
      }),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: json?.message ?? "Passkey sign-in failed." }
    return { user: json.data?.user }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/* ── Enrolment (signed-in) ──────────────────────────────────────────────── */

/** Register a new passkey for the signed-in user. */
export async function registerPasskey(username: string): Promise<{ error?: string }> {
  if (!isWebAuthnSupported()) {
    return { error: "Your browser doesn't support passkeys." }
  }

  let options: Record<string, unknown>
  try {
    const res = await fetch(`${AUTH()}AuthN/register/options`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !json?.data) {
      return { error: json?.message ?? "We couldn't start passkey registration." }
    }
    options = json.data as Record<string, unknown>
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }

  let credential: PublicKeyCredential | null
  try {
    const user = options.user as { id: string; name: string; displayName: string }
    const rp = options.rp as { id?: string; name?: string }
    const excludeCredentials = (
      (options.excludeCredentials as { id: string }[]) ?? []
    ).map((c) => ({ id: b64urlToBuffer(c.id), type: "public-key" as const }))

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawSelection = options.authenticatorSelection as any
    const authenticatorSelection: AuthenticatorSelectionCriteria | undefined = rawSelection
      ? {
          authenticatorAttachment: normAttachment(rawSelection.authenticatorAttachment),
          requireResidentKey: Boolean(rawSelection.requireResidentKey),
          userVerification: normUserVerification(rawSelection.userVerification),
        }
      : undefined

    credential = (await navigator.credentials.create({
      publicKey: {
        challenge: b64urlToBuffer(String(options.challenge)),
        // Drop non-standard extras (Fido2NetLib adds e.g. `icon`).
        rp: { id: rp?.id || undefined, name: rp?.name ?? "Siba" },
        user: {
          id: b64urlToBuffer(user.id),
          name: user.name,
          displayName: user.displayName ?? user.name,
        },
        pubKeyCredParams: normPubKeyParams(options.pubKeyCredParams),
        timeout: (options.timeout as number) ?? 60000,
        attestation: normAttestation(options.attestation),
        authenticatorSelection,
        excludeCredentials: excludeCredentials.length ? excludeCredentials : undefined,
      },
    })) as PublicKeyCredential | null
  } catch (err) {
    const cancelled = err instanceof DOMException && err.name === "NotAllowedError"
    return { error: cancelled ? "Passkey registration was cancelled." : "Passkey registration failed." }
  }
  if (!credential) return { error: "Passkey registration was cancelled." }

  const attestation = credential.response as AuthenticatorAttestationResponse
  try {
    const res = await fetch(`${AUTH()}AuthN/register/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        credentialResponse: {
          id: credential.id,
          rawId: bufferToB64url(credential.rawId),
          type: credential.type,
          response: {
            attestationObject: bufferToB64url(attestation.attestationObject),
            clientDataJSON: bufferToB64url(attestation.clientDataJSON),
          },
        },
      }),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: json?.message ?? "We couldn't save the passkey." }
    return {}
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** The signed-in user's registered passkey credential ids. */
export async function listPasskeys(): Promise<string[]> {
  try {
    const res = await fetch(`${AUTH()}AuthN/credentials`, {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return []
    return json.data as string[]
  } catch {
    return []
  }
}

/* ── MFA (TOTP) — signed-in management ──────────────────────────────────── */

export interface MfaSetup {
  setUpCode: string
  barcodeImageUrl: string
}

/** Whether MFA is currently enabled for the account. */
export async function checkMfa(username: string): Promise<boolean> {
  try {
    const res = await fetch(
      `${AUTH()}Account/check/mfa/${encodeURIComponent(username)}`,
      { headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    return json?.state === true && json?.data === true
  } catch {
    return false
  }
}

/** QR + manual code to add the account to an authenticator app. */
export async function setupMfa(username: string): Promise<{ data?: MfaSetup; error?: string }> {
  try {
    const res = await fetch(
      `${AUTH()}Account/setup/mfa/sibasaas/${encodeURIComponent(username)}`,
      { headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state || !json?.data)
      return { error: json?.message ?? "We couldn't start two-factor setup." }
    return {
      data: {
        setUpCode: String(json.data.setUpCode ?? ""),
        barcodeImageUrl: String(json.data.barcodeImageUrl ?? ""),
      },
    }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Toggle MFA on/off — requires a current authenticator code. */
export async function toggleMfa(
  username: string,
  code: string,
): Promise<{ error?: string }> {
  try {
    const res = await fetch(
      `${AUTH()}Account/toggle/mfa/${encodeURIComponent(code)}/${encodeURIComponent(username)}`,
      { method: "POST", headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: json?.message ?? "That code isn't valid." }
    return {}
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}
