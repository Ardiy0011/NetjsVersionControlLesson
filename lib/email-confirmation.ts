"use client"

import { AUTH as AUTH_PROXY } from "@/services/service"

/**
 * Email confirmation — the auth service's signup verification.
 *
 * Confirmation gates sign-in: the service refuses a session until the address
 * is verified (UserService.EmailNotConfirmedMessage). These helpers cover the
 * two things the portal has to do about that — land the link from the email,
 * and get a fresh link to someone who lost theirs.
 */

const AUTH = () => AUTH_PROXY

/**
 * Does this sign-in failure mean "confirm your email" rather than "wrong
 * password"? Matched on the service's wording, loosely enough to survive
 * punctuation edits but tightly enough not to catch other refusals.
 */
export function isUnconfirmedEmailError(message?: string | null): boolean {
  if (!message) return false
  const m = message.toLowerCase()
  return m.includes("confirm your email") || m.includes("confirm the email")
}

/** Complete confirmation from the link in the email. */
export async function confirmEmail(
  userId: string,
  token: string,
): Promise<{ message?: string; error?: string }> {
  try {
    const qs = new URLSearchParams({ userId, token })
    const res = await fetch(`${AUTH()}User/confirm/email?${qs.toString()}`)
    const json = await res.json().catch(() => null)
    if (!json?.state) {
      return { error: json?.message ?? "That confirmation link is invalid or has expired." }
    }
    return { message: json?.message ?? "Your email address is confirmed." }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/**
 * Ask for a fresh confirmation link. The service answers identically whether or
 * not the account exists (it's anonymous, so a truthful answer would leak which
 * addresses are registered) — so the caller shows its message as-is.
 */
export async function resendConfirmation(
  account: string,
): Promise<{ message?: string; error?: string }> {
  try {
    const res = await fetch(`${AUTH()}User/resend/confirmation`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ account }),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) {
      return { error: json?.message ?? "We couldn't send a new link. Please try again." }
    }
    return { message: json?.message ?? "If that account needs confirming, we've sent a new link." }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}
