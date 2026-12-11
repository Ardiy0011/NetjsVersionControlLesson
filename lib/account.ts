"use client"

import { AUTH as AUTH_PROXY } from "@/services/service"

/**
 * Self-service account deletion (through the BFF proxy → auth service).
 *
 * The backend decides the path:
 *   · no organization ties → deleted immediately (sessions revoked)
 *   · attached to a company organization → SCHEDULED under the Terms-of-Service
 *     30-day window; the auth service's AccountDeletionWorker completes it.
 */

const AUTH = () => AUTH_PROXY

export interface AccountDeletionResult {
  scheduled: boolean
  effectiveAtUtc: string | null
  message: string
}

export interface ProfileUpdate {
  firstName: string
  lastName: string
  gender?: string
  phoneNumber?: string
}

/** Self-service profile update (name/gender/phone — email and username are fixed). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function updateMyProfile(update: ProfileUpdate): Promise<{ data?: any; error?: string }> {
  try {
    const res = await fetch(`${AUTH()}Account/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(update),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !json?.data) {
      return { error: json?.message ?? "We couldn't save your profile." }
    }
    return { data: json.data }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

export async function requestAccountDeletion(): Promise<
  { data?: AccountDeletionResult; error?: string }
> {
  try {
    const res = await fetch(`${AUTH()}Account/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) {
      return { error: json?.message ?? "We couldn't process the deletion request." }
    }
    return {
      data: {
        scheduled: Boolean(json.data?.scheduled),
        effectiveAtUtc: json.data?.effectiveAtUtc ?? null,
        message: String(json.message ?? ""),
      },
    }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}
