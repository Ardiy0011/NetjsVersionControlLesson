"use client"

import { ROUTES } from "@/services/service"
import { AUTH as AUTH_PROXY } from "@/services/service"

/**
 * Organization APIs, all through the BFF proxy (the token rides in an httpOnly
 * cookie, injected server-side).
 *
 * Note we use `api/Account/my/organizations` — the SELF-SCOPED endpoint. The
 * older `api/UserOrganization/by/user/{id}` is admin-gated and 403s for a normal
 * customer, and it doesn't return the org `type` we need to tell an individual
 * from a company.
 */

const AUTH = () => AUTH_PROXY

export type OrgType = "Personal" | "Company"

export type MyOrganization = {
  organizationId: string
  organizationName: string
  /** "Personal" = the auto-created individual workspace; "Company" = a real org. */
  type: OrgType
  isCurrent: boolean
  /** The caller's role in this organization: "Owner" | "Admin" | "User". */
  role: "Owner" | "Admin" | "User"
  logoUrl: string | null
}

export type CompanyOnboardingInput = {
  name: string
  description?: string
  countryCode?: string
  countryName?: string
  businessTypeCode?: string
  businessTypeName?: string
  email?: string
  phoneNumber?: string
}

/** The caller's organizations. Empty ⇒ they have none. */
export async function fetchMyOrganizations(): Promise<MyOrganization[] | null> {
  try {
    const res = await fetch(`${AUTH()}Account/my/organizations`, {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return null
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return ((json.data ?? []) as any[]).map((o) => ({
      organizationId: String(o.organizationId),
      organizationName: String(o.organizationName ?? ""),
      type: o.type === "Personal" ? "Personal" : "Company",
      isCurrent: Boolean(o.isCurrent),
      role: o.role === "Owner" || o.role === "Admin" ? o.role : "User",
      logoUrl: o.logoUrl ?? null,
    }))
  } catch {
    return null
  }
}

/**
 * True when the user is effectively an "individual": no organizations, or only
 * their auto-created Personal workspace. That's the cue to offer company
 * onboarding — not an error state.
 */
export function isIndividual(orgs: MyOrganization[]): boolean {
  if (orgs.length === 0) return true
  return orgs.every((o) => o.type === "Personal")
}

/**
 * Only fully-registered organizations (type Company). The auto-created
 * Personal/provisional workspace must NEVER be listed as an organization —
 * org pickers show companies only; the personal workspace is a separate,
 * quieter "continue as individual" affordance.
 */
export function companyOrganizations(orgs: MyOrganization[]): MyOrganization[] {
  return orgs.filter((o) => o.type === "Company")
}

/** The user's auto-created personal workspace, if any. */
export function personalWorkspace(orgs: MyOrganization[]): MyOrganization | null {
  return orgs.find((o) => o.type === "Personal") ?? null
}

/** Create a company. Any authenticated user may do this — including an individual. */
export async function createCompany(
  input: CompanyOnboardingInput,
): Promise<{ organizationId?: string; error?: string }> {
  try {
    // Route note: the auth service moved create from .../onboarding/company to
    // the controller root (POST api/organization/onboarding).
    const res = await fetch(`${AUTH()}organization/onboarding`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
    const json = await res.json().catch(() => null)
    if (json?.state) {
      return { organizationId: json.data?.id ?? json.data?.organizationId }
    }
    // ProblemDetails (model-state) vs the service's envelope.
    if (json?.errors && typeof json.errors === "object") {
      const msgs = Object.values(json.errors as Record<string, string[]>).flat().filter(Boolean)
      if (msgs.length) return { error: msgs.join(" ") }
    }
    return { error: json?.message ?? "We couldn't create the organization. Please try again." }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/**
 * Switch the active organization. This re-mints the token — REQUIRED after
 * creating a company, or the session keeps `org_type: Personal` and company
 * features stay locked.
 */
export async function switchOrganization(organizationId: string): Promise<string | null> {
  try {
    const res = await fetch(ROUTES.switchOrg, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId }),
    })
    const json = await res.json().catch(() => null)
    return json?.state ? null : (json?.message ?? "We couldn't switch organization.")
  } catch {
    return "We couldn't reach the server. Please try again."
  }
}
