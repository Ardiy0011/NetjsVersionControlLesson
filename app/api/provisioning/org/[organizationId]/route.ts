import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { ACCESS_COOKIE } from "@/lib/bff/config"
import { fetchOrgProvisioningRows } from "@/lib/bff/provisioning"
import { isExpired, sessionFromToken } from "@/lib/bff/session"

/**
 * Provisioning state for every application an organization can launch — one
 * browser request instead of one per card.
 *
 * The fan-out itself lives in `lib/bff/provisioning.ts`, shared with the launch
 * route so the list view and the gate agree on what "ready" means.
 *
 * Returns the same DTO shape as the single-subscription endpoint, as an array, so
 * the client maps both with one function.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ organizationId: string }> },
) {
  const { organizationId } = await ctx.params
  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value

  if (!access || isExpired(access)) {
    return NextResponse.json({ state: false, message: "Not signed in.", data: [] }, { status: 401 })
  }

  // Render-only check that stops an obvious cross-tenant fetch early. The
  // subscription service enforces tenant scoping itself on every call behind
  // this — the check here just avoids pointless fan-out, and is not the boundary.
  const session = sessionFromToken(access)
  if (!session?.isAdmin && session?.organizationId && session.organizationId !== organizationId) {
    return NextResponse.json(
      {
        state: false,
        message: "You are not authorized to read this organization's applications.",
        data: [],
      },
      { status: 403 },
    )
  }

  const data = await fetchOrgProvisioningRows(access, organizationId)
  return NextResponse.json({ state: true, message: "Success", data })
}
