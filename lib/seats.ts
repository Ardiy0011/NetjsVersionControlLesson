"use client"

/**
 * Seat assignment on per-seat subscriptions (through the BFF proxy → subscription
 * service).
 *
 * Two distinct ideas that must not be conflated:
 *   · seats BOUGHT   — `OrgSubscription.seatQuantity`, billing, in lib/subscriptions
 *   · seats ASSIGNED — who may actually open the app, here
 *
 * An organization can pay for twelve and have given out four.
 */

import { storage } from "@sibaui/core"
import { SUB as SUB_PROXY } from "@/services/service"

const SUB = () => SUB_PROXY

/** Who to stamp on write DTOs. */
function currentActor(): string {
  const u = storage.getJsonSession("user") as { userName?: string; email?: string } | null
  return u?.userName || u?.email || "customer"
}

export type SeatStatusName = "Invited" | "Active" | "Revoked"

const SEAT_STATUS: Record<number, SeatStatusName> = {
  1: "Invited",
  2: "Active",
  3: "Revoked",
}

function seatStatus(v: unknown): SeatStatusName {
  if (typeof v === "string") return v as SeatStatusName
  return SEAT_STATUS[Number(v)] ?? "Invited"
}

export interface Seat {
  id: string
  email: string
  fullName: string | null
  /** Null until the holder has signed in at least once. */
  userId: string | null
  /**
   * `Invited` means assigned but not yet claimed — it still consumes a seat, so the
   * UI must count it as used rather than showing it as spare capacity.
   */
  status: SeatStatusName
  assignedAtUtc: string
  assignedBy: string | null
  /**
   * The role this person was given inside the application, chosen when the seat was
   * assigned. Null for seats assigned before roles existed, or where the application
   * declares none — in both cases the application applies its own default.
   */
  appRoleCode: string | null
}

/** One role an application says a seat may be given. Codes are the application own. */
export interface AssignableRole {
  code: string
  name: string
}

export interface SeatOverview {
  organizationSubscriptionId: string
  /** 1 = flat rate, 2 = per seat. Seats are only meaningful on 2. */
  pricingModel: number
  /** Bought and billed for. */
  seatQuantity: number
  pendingSeatQuantity: number | null
  /** Given out (Invited + Active). */
  assignedCount: number
  availableCount: number
  seats: Seat[]
  /**
   * What this application allows a seat holder to be. Empty when it declares nothing,
   * in which case the assign form shows no role field at all rather than an empty
   * dropdown the administrator cannot act on.
   */
  assignableRoles: AssignableRole[]
}

export type SeatRequestStatusName = "Pending" | "Approved" | "Declined" | "Cancelled"

const REQUEST_STATUS: Record<number, SeatRequestStatusName> = {
  1: "Pending",
  2: "Approved",
  3: "Declined",
  4: "Cancelled",
}

function requestStatus(v: unknown): SeatRequestStatusName {
  if (typeof v === "string") return v as SeatRequestStatusName
  return REQUEST_STATUS[Number(v)] ?? "Pending"
}

export interface SeatRequest {
  id: string
  organizationSubscriptionId: string
  applicationId: string
  applicationName: string
  subscriptionPlanName: string
  requestedByUserId: string
  requestedByEmail: string
  requestedByName: string | null
  justification: string | null
  status: SeatRequestStatusName
  requestedAtUtc: string
  reviewedBy: string | null
  reviewNotes: string | null
}

function mapSeat(s: Record<string, unknown>): Seat {
  return {
    id: String(s.id),
    email: String(s.email ?? ""),
    fullName: (s.fullName as string) ?? null,
    userId: (s.userId as string) ?? null,
    status: seatStatus(s.status),
    assignedAtUtc: String(s.assignedAtUtc ?? ""),
    assignedBy: (s.assignedBy as string) ?? null,
    appRoleCode: (s.appRoleCode as string) ?? null,
  }
}

function mapAssignableRole(r: Record<string, unknown>): AssignableRole {
  const code = String(r.code ?? "")
  // A role with no display name is still pickable; showing its code beats a blank row.
  return { code, name: String(r.name ?? "") || code }
}

function mapRequest(r: Record<string, unknown>): SeatRequest {
  return {
    id: String(r.id),
    organizationSubscriptionId: String(r.organizationSubscriptionId ?? ""),
    applicationId: String(r.applicationId ?? ""),
    applicationName: String(r.applicationName ?? ""),
    subscriptionPlanName: String(r.subscriptionPlanName ?? ""),
    requestedByUserId: String(r.requestedByUserId ?? ""),
    requestedByEmail: String(r.requestedByEmail ?? ""),
    requestedByName: (r.requestedByName as string) ?? null,
    justification: (r.justification as string) ?? null,
    status: requestStatus(r.status),
    requestedAtUtc: String(r.requestedAtUtc ?? ""),
    reviewedBy: (r.reviewedBy as string) ?? null,
    reviewNotes: (r.reviewNotes as string) ?? null,
  }
}

function extractError(json: unknown, fallback: string): string {
  const j = json as { message?: string } | null
  return j?.message?.trim() || fallback
}

/** The seat position on one subscription. Null when it can't be read. */
export async function fetchSeatOverview(subscriptionId: string): Promise<SeatOverview | null> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/${subscriptionId}/seats/assignments`,
      { headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state || !json.data) return null

    const d = json.data as Record<string, unknown>
    return {
      organizationSubscriptionId: String(d.organizationSubscriptionId ?? subscriptionId),
      pricingModel: Number(d.pricingModel) || 1,
      seatQuantity: Number(d.seatQuantity) || 0,
      pendingSeatQuantity: d.pendingSeatQuantity == null ? null : Number(d.pendingSeatQuantity),
      assignedCount: Number(d.assignedCount) || 0,
      availableCount: Number(d.availableCount) || 0,
      seats: Array.isArray(d.seats) ? (d.seats as Record<string, unknown>[]).map(mapSeat) : [],
      assignableRoles: Array.isArray(d.assignableRoles)
        ? (d.assignableRoles as Record<string, unknown>[]).map(mapAssignableRole).filter((r) => r.code)
        : [],
    }
  } catch {
    return null
  }
}

/**
 * Gives a seat to an email address.
 *
 * Pass `userId` when the person is already a member — take it from the auth service's
 * member list, never from anything the recipient supplied — and the seat is usable at
 * once. Omit it for someone with no account yet: the seat is held against the address
 * and attached later by `bindPendingSeats`.
 *
 * Inviting them to the organization is a separate step (`createInvitation` in
 * lib/org-management), which the seats page does FIRST so a failure leaves someone
 * invited without a seat rather than a seat reserved for someone who never got an
 * email.
 */
export async function assignSeat(
  subscriptionId: string,
  email: string,
  fullName?: string,
  userId?: string,
  appRoleCode?: string,
): Promise<{ seat: Seat } | { error: string }> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/${subscriptionId}/seats/assignments`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, fullName, userId, appRoleCode, createdBy: currentActor() }),
      },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json, "We couldn't assign that seat.") }
    return { seat: mapSeat(json.data as Record<string, unknown>) }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/**
 * Attaches seats held for people who had no account to the accounts they now have.
 *
 * Called by the Seats page on load, with the member list it already has from the auth
 * service. This is what turns an invited seat into a working one — driven by an
 * administrator, so the email-to-account mapping never comes from the person who
 * stands to gain the seat.
 *
 * Best-effort: a failure here only delays a seat becoming active until the next visit,
 * so it never blocks the page.
 */
export async function bindPendingSeats(
  organizationId: string,
  members: { email: string; userId: string }[],
): Promise<number> {
  if (members.length === 0) return 0
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/seats/bind/by/organization/${organizationId}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ members }),
      },
    )
    const json = await res.json().catch(() => null)
    return json?.state ? Number(json.data) || 0 : 0
  } catch {
    return 0
  }
}

/** Withdraws a seat, freeing it for someone else. */
export async function revokeSeat(
  subscriptionId: string,
  seatId: string,
): Promise<{ error: string } | null> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/${subscriptionId}/seats/assignments/${seatId}`,
      { method: "DELETE", headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json, "We couldn't revoke that seat.") }
    return null
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/**
 * Raises the current user's own request for a seat.
 *
 * `notifyEmails` are the organization's Owners/Admins, so they get an email as well
 * as the in-app notice. Addressing only — the in-app notice is written server-side
 * against the organization and does not depend on this list, and the server caps it.
 */
export async function requestSeat(
  subscriptionId: string,
  justification?: string,
  notifyEmails?: string[],
): Promise<{ request: SeatRequest } | { error: string }> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/${subscriptionId}/seats/requests`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ justification, notifyEmails }),
      },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json, "We couldn't send your request.") }
    return { request: mapRequest(json.data as Record<string, unknown>) }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** The organization's seat requests — the admin queue, pending first. Empty on failure. */
export async function fetchSeatRequests(organizationId: string): Promise<SeatRequest[]> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/seats/requests/by/organization/${organizationId}`,
      { headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return []
    return (json.data as Record<string, unknown>[]).map(mapRequest)
  } catch {
    return []
  }
}

/**
 * Answers a request. Approving assigns a seat; it FAILS when none is free, leaving
 * the request open so the admin can buy a seat and approve this same one.
 */
export async function reviewSeatRequest(
  requestId: string,
  decision: "approve" | "decline",
  reviewNotes?: string,
): Promise<{ request: SeatRequest } | { error: string }> {
  try {
    const res = await fetch(
      `${SUB()}api/organization/subscriptions/seats/requests/${requestId}/${decision}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewNotes }),
      },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json, "We couldn't record that decision.") }
    return { request: mapRequest(json.data as Record<string, unknown>) }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}
