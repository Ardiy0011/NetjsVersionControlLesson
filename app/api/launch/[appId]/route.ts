import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  ACCESS_COOKIE,
  LAUNCH_COOKIE_DOMAIN,
  SUBSCRIPTION_SERVICE_URL,
} from "@/lib/bff/config"
import { checkLaunchReadiness } from "@/lib/bff/provisioning"
import { isExpired, sessionFromToken } from "@/lib/bff/session"

/**
 * App launch with context handoff.
 *
 * Resolves the app's launch URL server-side (intentional-redirect safety), and
 * stamps the `siba_ctx` cookie carrying the ids the target application needs —
 * organization, user, application. The target app reads the cookie when the
 * user arrives and exchanges the organization id for its entitlements via the
 * subscription service (`POST api/entitlements/generate`), which returns the
 * encrypted, signed entitlement bundle (codes, apps, seat cap).
 *
 * The cookie is deliberately NOT httpOnly: it holds only non-secret ids (no
 * token), and the target app may be a SPA that reads document.cookie. Its
 * `domain` comes from LAUNCH_COOKIE_DOMAIN in lib/bff/config.ts: `.sibapps.com`
 * in production so sibling apps receive it, host-only on localhost (which
 * already spans ports).
 */

const LAUNCH_CONTEXT_COOKIE = "siba_ctx"

export async function GET(req: Request, ctx: { params: Promise<{ appId: string }> }) {
  const { appId } = await ctx.params
  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value

  if (!access || isExpired(access)) {
    return NextResponse.json({ state: false, message: "Not signed in." }, { status: 401 })
  }
  const session = sessionFromToken(access)
  if (!session?.organizationId) {
    return NextResponse.json(
      { state: false, message: "Select an organization before launching an app." },
      { status: 400 },
    )
  }

  // Resolve the launch URL — the subscription service checks the subscription.
  let upstream: Response
  try {
    upstream = await fetch(`${SUBSCRIPTION_SERVICE_URL}api/application/${appId}/launch`, {
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${access}` },
      cache: "no-store",
    })
  } catch {
    return NextResponse.json(
      { state: false, message: "We couldn't reach the subscription service." },
      { status: 502 },
    )
  }
  const json = await upstream.json().catch(() => null)
  const url: string | undefined = json?.data?.url ?? json?.data?.launchUrl
  if (!json?.state || !url) {
    return NextResponse.json(
      { state: false, message: json?.message ?? "We couldn't open that application." },
      { status: upstream.ok ? 404 : upstream.status },
    )
  }

  // The subscription being Active is not the same fact as the application
  // existing. This is the last gate before the browser leaves, and it is the one
  // that has to hold: card affordances can be bypassed by a bookmark or a direct
  // /launch/{appId} link, and landing there mid-provisioning is exactly the
  // broken-application experience the gate exists to prevent.
  const readiness = await checkLaunchReadiness(access, session.organizationId, appId)
  if (!readiness.ready) {
    return NextResponse.json(
      {
        state: false,
        message:
          readiness.reason === "failed"
            ? "We couldn't finish setting up this application. Our team has been notified."
            : "This application is still being set up. We'll email you as soon as it's ready.",
        data: { provisioning: readiness.reason, provisioningId: readiness.provisioningId },
      },
      { status: 409 },
    )
  }

  // The handoff context — everything the target app needs to fetch entitlements.
  const context = {
    organizationId: session.organizationId,
    userId: session.userId,
    userName: session.userName,
    applicationId: appId,
    issuedAt: new Date().toISOString(),
  }

  const res = NextResponse.json({ state: true, message: "Success", data: { url } })
  res.cookies.set(
    LAUNCH_CONTEXT_COOKIE,
    Buffer.from(JSON.stringify(context)).toString("base64url"),
    {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12, // matches the access-token life
      ...(LAUNCH_COOKIE_DOMAIN ? { domain: LAUNCH_COOKIE_DOMAIN } : {}),
    },
  )
  return res
}
