"use client"

import { AUTH as AUTH_PROXY } from "@/services/service"

/**
 * Organization management + member invitations (through the BFF proxy → auth
 * service). The backend authorizes every call against the CALLER's membership
 * role — these helpers only shape requests and responses.
 */

const AUTH = () => AUTH_PROXY

/** UserOrganizationRole on the wire: Owner=1, Admin=2, User=3. */
export type OrgRoleName = "Owner" | "Admin" | "User"

export const ORG_ROLE_VALUE: Record<OrgRoleName, number> = {
  Owner: 1,
  Admin: 2,
  User: 3,
}

export function orgRoleName(v: unknown): OrgRoleName {
  if (v === 1 || v === "1" || v === "Owner") return "Owner"
  if (v === 2 || v === "2" || v === "Admin") return "Admin"
  return "User"
}

export interface OrgProfile {
  id: string
  name: string
  description: string | null
  email: string | null
  phoneNumber: string | null
  countryCode: string
  countryName: string
  businessTypeCode: string
  businessTypeName: string
  type: "Personal" | "Company"
  logoUrl: string | null
  createdDate?: string
}

export interface OrgMember {
  userId: string
  fullName: string
  userName: string
  email: string
  role: OrgRoleName
  joinedDate: string
}

export interface OrgOverview {
  organization: OrgProfile
  members: OrgMember[]
  myRole: OrgRoleName
}

function extractError(json: unknown): string | null {
  if (!json || typeof json !== "object") return null
  const j = json as Record<string, unknown>
  if (typeof j.message === "string" && j.message) return j.message
  const errors = j.errors as Record<string, string[]> | undefined
  if (errors) {
    const msgs = Object.values(errors).flat().filter(Boolean)
    if (msgs.length) return msgs.join(" ")
  }
  return null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProfile(d: any): OrgProfile {
  return {
    id: String(d.id),
    name: String(d.name ?? ""),
    description: d.description ?? null,
    email: d.email ?? null,
    phoneNumber: d.phoneNumber ?? null,
    countryCode: String(d.countryCode ?? ""),
    countryName: String(d.countryName ?? ""),
    businessTypeCode: String(d.businessTypeCode ?? ""),
    businessTypeName: String(d.businessTypeName ?? ""),
    type: d.type === 2 || d.type === "2" || d.type === "Personal" ? "Personal" : "Company",
    logoUrl: d.logoUrl ?? null,
    createdDate: d.createdDate ?? undefined,
  }
}

/** The management overview: profile, members, my role. */
export async function fetchOrgOverview(
  orgId: string,
): Promise<{ data?: OrgOverview; error?: string }> {
  try {
    const res = await fetch(`${AUTH()}organization/management/overview`, {
      headers: { "Content-Type": "application/json", "X-OTAG": orgId },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json) ?? "We couldn't load the organization." }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d = json.data as any
    return {
      data: {
        organization: mapProfile(d.organization ?? {}),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        members: ((d.members ?? []) as any[]).map((m) => ({
          userId: String(m.userId),
          fullName: String(m.fullName ?? ""),
          userName: String(m.userName ?? ""),
          email: String(m.email ?? ""),
          role: orgRoleName(m.role),
          joinedDate: String(m.joinedDate ?? ""),
        })),
        myRole: orgRoleName(d.myRole),
      },
    }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

export interface OrgProfileUpdate {
  name: string
  description?: string | null
  email?: string | null
  phoneNumber?: string | null
  countryCode?: string
  countryName?: string
  businessTypeCode?: string
  businessTypeName?: string
}

/** Update the editable profile fields (Owner/Admin). */
export async function updateOrgProfile(
  orgId: string,
  update: OrgProfileUpdate,
): Promise<{ data?: OrgProfile; error?: string }> {
  try {
    const res = await fetch(`${AUTH()}organization/management/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-OTAG": orgId },
      body: JSON.stringify(update),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json) ?? "We couldn't save the changes." }
    return { data: mapProfile(json.data ?? {}) }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Upload the organization's profile image (PNG/JPEG/WebP/GIF ≤ 1 MB). */
export async function uploadOrgLogo(
  orgId: string,
  file: File,
): Promise<{ data?: OrgProfile; error?: string }> {
  try {
    const form = new FormData()
    form.append("file", file)
    const res = await fetch(`${AUTH()}organization/management/logo`, {
      method: "POST",
      headers: { "X-OTAG": orgId },
      body: form,
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json) ?? "We couldn't upload the image." }
    return { data: mapProfile(json.data ?? {}) }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Grant a member a role (Owner only). Granting Owner = handoff/spread. */
export async function setMemberRole(
  orgId: string,
  userId: string,
  role: OrgRoleName,
): Promise<{ message?: string; error?: string }> {
  try {
    const res = await fetch(
      `${AUTH()}organization/management/members/${encodeURIComponent(userId)}/role`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-OTAG": orgId },
        body: JSON.stringify({ role: ORG_ROLE_VALUE[role] }),
      },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json) ?? "We couldn't change the role." }
    return { message: json.message }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Remove a member (Owner only). */
export async function removeMember(
  orgId: string,
  userId: string,
): Promise<{ message?: string; error?: string }> {
  try {
    const res = await fetch(
      `${AUTH()}organization/management/members/${encodeURIComponent(userId)}`,
      { method: "DELETE", headers: { "X-OTAG": orgId } },
    )
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json) ?? "We couldn't remove the member." }
    return { message: json.message }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Danger zone: delete the organization (Owner only). */
export async function deleteOrganization(
  orgId: string,
): Promise<{ message?: string; error?: string }> {
  try {
    const res = await fetch(`${AUTH()}organization/management`, {
      method: "DELETE",
      headers: { "X-OTAG": orgId },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: extractError(json) ?? "We couldn't delete the organization." }
    return { message: json.message }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/* ── Member invitations — v1 invitation API ─────────────────────────────────
 *
 * POST   api/v1/organizations/{orgId}/invitations            (Idempotency-Key)
 * GET    api/v1/organizations/{orgId}/invitations?skip&take  (emails masked)
 * POST   .../invitations/{id}/revoke
 * POST   .../invitations/{id}/resend    → NEW invitation id (old superseded)
 * GET    .../invitations/{id}/delivery
 *
 * The invitation token travels ONLY in the recipient's email (URL fragment) —
 * there is deliberately no way to read it back or preview an invitation, so
 * the UI has no "copy link"; delivery status + resend replace it.
 * Enums arrive as numbers; failure codes are the prefix of `message` before
 * the first colon.
 */

export type InvitationStatusName =
  | "PendingDelivery"
  | "PendingAcceptance"
  | "Accepted"
  | "Expired"
  | "Revoked"
  | "Superseded"
  | "Failed"

const INVITATION_STATUS: Record<number, InvitationStatusName> = {
  1: "PendingDelivery",
  2: "PendingAcceptance",
  3: "Accepted",
  4: "Expired",
  5: "Revoked",
  6: "Superseded",
  7: "Failed",
}

export function invitationStatusName(v: unknown): InvitationStatusName {
  return INVITATION_STATUS[Number(v)] ?? "Failed"
}

export type DeliveryStatusName = "Pending" | "Processing" | "Delivered" | "Failed" | "DeadLettered"

const DELIVERY_STATUS: Record<number, DeliveryStatusName> = {
  1: "Pending",
  2: "Processing",
  3: "Delivered",
  4: "Failed",
  5: "DeadLettered",
}

export interface OrgInvitation {
  id: string
  organizationId: string
  /** Masked by the backend on purpose (e.g. "a***@acme.com"). */
  email: string
  role: OrgRoleName
  status: InvitationStatusName
  expiresAtUtc: string
  createdDate: string
}

export interface InvitationOperation {
  invitationId: string
  status: InvitationStatusName
  expiresAtUtc: string
  /** True = the person is already an active member; no email was sent. */
  alreadyMember: boolean
}

export interface InvitationDelivery {
  invitationId: string
  status: DeliveryStatusName
  attemptCount: number
  lastAttemptAtUtc: string | null
  nextAttemptAtUtc: string | null
  dispatchedAtUtc: string | null
  lastErrorCode: string | null
}

export interface InvitationCreate {
  email: string
  firstName?: string
  lastName?: string
  /** Owner cannot be assigned by invitation; Admin only by an Owner. */
  role?: Exclude<OrgRoleName, "Owner">
}

/** "SeatLimitReached: …" → { code, message } per the backend's error contract. */
function splitFailureCode(message: string | undefined): { code: string | null; text: string } {
  if (!message) return { code: null, text: "" }
  const idx = message.indexOf(":")
  if (idx > 0 && /^[A-Za-z]+$/.test(message.slice(0, idx))) {
    return { code: message.slice(0, idx), text: message.slice(idx + 1).trim() }
  }
  return { code: null, text: message }
}

const INVITE_ERROR_COPY: Record<string, string> = {
  Disabled: "Invitations aren't enabled on this environment.",
  Unauthorized: "Only an organization owner or admin can manage invitations.",
  ForbiddenRoleDelegation: "You aren't allowed to assign that role.",
  OrganizationNotFound: "We couldn't find this organization.",
  SeatLimitReached: "All seats on your plan are in use — upgrade to invite more people.",
  IdempotencyConflict: "This request conflicts with an earlier one — start a fresh invitation.",
  AccountUnavailable: "That account can't be invited right now — contact support.",
  InvitationNotFound: "That invitation no longer exists.",
  ResendCooldown: "That invitation was sent moments ago — wait a bit before resending.",
  InvalidRequest: "Check the invitation details and try again.",
}

function inviteError(json: unknown, fallback: string): string {
  const raw = extractError(json)
  const { code, text } = splitFailureCode(raw ?? undefined)
  if (code && INVITE_ERROR_COPY[code]) return INVITE_ERROR_COPY[code]
  return text || fallback
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapInvitation(d: any): OrgInvitation {
  return {
    id: String(d.id),
    organizationId: String(d.organizationId ?? ""),
    email: String(d.email ?? ""),
    role: orgRoleName(d.role),
    status: invitationStatusName(d.status),
    expiresAtUtc: String(d.expiresAtUtc ?? ""),
    createdDate: String(d.createdDate ?? ""),
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOperation(d: any): InvitationOperation {
  return {
    invitationId: String(d.invitationId ?? ""),
    status: invitationStatusName(d.status),
    expiresAtUtc: String(d.expiresAtUtc ?? ""),
    alreadyMember: Boolean(d.alreadyMember),
  }
}

/**
 * Create ONE invitation (Owner/Admin). Supply a stable idempotencyKey per
 * logical submission — reuse it for retries of the same request, never for a
 * changed one.
 */
export async function createInvitation(
  orgId: string,
  invite: InvitationCreate,
  idempotencyKey: string,
): Promise<{ data?: InvitationOperation; error?: string }> {
  try {
    const res = await fetch(`${AUTH()}v1/organizations/${orgId}/invitations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        email: invite.email,
        firstName: invite.firstName || null,
        lastName: invite.lastName || null,
        role: ORG_ROLE_VALUE[invite.role ?? "User"],
      }),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json?.state) {
      return { error: inviteError(json, "We couldn't create the invitation.") }
    }
    return { data: mapOperation(json.data ?? {}) }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** A page of the org's invitations (Owner/Admin). Emails are masked. */
export async function fetchInvitations(
  orgId: string,
  skip = 0,
  take = 50,
): Promise<{ data?: OrgInvitation[]; error?: string }> {
  try {
    const res = await fetch(
      `${AUTH()}v1/organizations/${orgId}/invitations?skip=${skip}&take=${take}`,
      { headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!res.ok || !json?.state) {
      return { error: inviteError(json, "We couldn't load invitations.") }
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { data: ((json.data ?? []) as any[]).map(mapInvitation) }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Revoke a pending invitation (Owner/Admin). */
export async function revokeInvitation(
  orgId: string,
  invitationId: string,
  reason?: string,
): Promise<{ message?: string; error?: string }> {
  try {
    const res = await fetch(
      `${AUTH()}v1/organizations/${orgId}/invitations/${invitationId}/revoke`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason ?? null }),
      },
    )
    const json = await res.json().catch(() => null)
    if (!res.ok || !json?.state) {
      return { error: inviteError(json, "We couldn't revoke the invitation.") }
    }
    return { message: "Invitation revoked." }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/**
 * Resend (Owner/Admin): issues a NEW invitation superseding the old one —
 * use the returned invitationId from here on. 15-min cooldown applies.
 */
export async function resendInvitation(
  orgId: string,
  invitationId: string,
): Promise<{ data?: InvitationOperation; error?: string }> {
  try {
    const res = await fetch(
      `${AUTH()}v1/organizations/${orgId}/invitations/${invitationId}/resend`,
      { method: "POST", headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!res.ok || !json?.state) {
      return { error: inviteError(json, "We couldn't resend the invitation.") }
    }
    return { data: mapOperation(json.data ?? {}) }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** Email delivery state for one invitation (Owner/Admin). */
export async function fetchInvitationDelivery(
  orgId: string,
  invitationId: string,
): Promise<{ data?: InvitationDelivery; error?: string }> {
  try {
    const res = await fetch(
      `${AUTH()}v1/organizations/${orgId}/invitations/${invitationId}/delivery`,
      { headers: { "Content-Type": "application/json" } },
    )
    const json = await res.json().catch(() => null)
    if (!res.ok || !json?.state) {
      return { error: inviteError(json, "We couldn't load the delivery state.") }
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d = json.data as any
    return {
      data: {
        invitationId: String(d.invitationId ?? invitationId),
        status: DELIVERY_STATUS[Number(d.status)] ?? "Failed",
        attemptCount: Number(d.attemptCount) || 0,
        lastAttemptAtUtc: d.lastAttemptAtUtc ?? null,
        nextAttemptAtUtc: d.nextAttemptAtUtc ?? null,
        dispatchedAtUtc: d.dispatchedAtUtc ?? null,
        lastErrorCode: d.lastErrorCode ?? null,
      },
    }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}
