import "server-only"

/**
 * The shape the client is allowed to know about — derived by decoding the JWT
 * server-side. This is for RENDERING ONLY: the services enforce authorization
 * themselves, so we never trust these claims for access decisions.
 */
export type Session = {
  userId: string
  userName: string
  organizationId: string | null
  orgType: "Personal" | "Company" | null
  isAdmin: boolean
}

/**
 * Decode a JWT payload without verifying it. Verification is the services' job
 * (they hold the signing secret); we only need the claims to decide what UI to
 * show. Never use this to grant access.
 */
export function decodeJwt(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split(".")[1]
    if (!payload) return null
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/")
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=")
    return JSON.parse(Buffer.from(padded, "base64").toString("utf8"))
  } catch {
    return null
  }
}

const str = (v: unknown): string | null => (typeof v === "string" && v.length ? v : null)

/** Build the render-only session from an access token. */
export function sessionFromToken(token: string): Session | null {
  const c = decodeJwt(token)
  if (!c) return null

  /**
   * Platform-admin claim.
   *
   * MUST mirror the subscription service's `PlatformAdmin` policy (Program.cs),
   * which accepts EITHER a role claim of "Admin" OR a `sub`/nameidentifier of
   * "Admin". Reading only `role` — as this did — meant `isAdmin` was always
   * false: the auth service emits no role claim at all. It writes
   * `new("sub", user.IsAdmin ? "Admin" : "User")` and nothing else, so the one
   * spelling the portal checked was the one never sent.
   *
   * Nothing failed loudly, because the services enforce authorization
   * themselves — the portal just silently dropped every admin affordance and
   * every admin bypass in the BFF routes.
   */
  const adminClaim =
    str(c["role"]) ??
    str(c["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]) ??
    str(c["sub"]) ??
    str(c["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"])
  const orgType = str(c["org_type"])

  return {
    userId:
      str(c["sid"]) ??
      str(c["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"]) ??
      "",
    userName:
      str(c["name"]) ??
      str(c["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"]) ??
      "",
    organizationId: str(c["Organization"]) ?? str(c["organization"]),
    orgType: orgType === "Personal" || orgType === "Company" ? orgType : null,
    isAdmin: adminClaim === "Admin",
  }
}

/** True when the token's `exp` is in the past (or unreadable). */
export function isExpired(token: string): boolean {
  const c = decodeJwt(token)
  const exp = c?.["exp"]
  if (typeof exp !== "number") return true
  return Date.now() >= exp * 1000
}
