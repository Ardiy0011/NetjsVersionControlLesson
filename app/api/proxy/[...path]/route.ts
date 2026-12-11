import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  AUTH_SERVICE_URL,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  SUBSCRIPTION_SERVICE_URL,
  cookieOptions,
} from "@/lib/bff/config"
import { isExpired } from "@/lib/bff/session"

/**
 * Same-origin proxy to the backend services.
 *
 *   /api/proxy/auth/**  -> Auth service
 *   /api/proxy/sub/**   -> Subscription service
 *
 * It attaches the access token from the httpOnly cookie, so the browser never
 * holds a credential. Because the browser only ever calls this app's own origin,
 * CORS and the ASP.NET dev certificate stop being a factor.
 *
 * On a 401 it refreshes ONCE and retries; refresh tokens rotate and reuse is
 * detected server-side, so a refresh in flight is serialized (see `refreshLock`).
 */

type Upstream = { base: string; rest: string } | null

function resolve(path: string[]): Upstream {
  const [head, ...rest] = path
  if (head === "auth") return { base: AUTH_SERVICE_URL, rest: rest.join("/") }
  if (head === "sub") return { base: SUBSCRIPTION_SERVICE_URL, rest: rest.join("/") }
  return null
}

/**
 * Single-flight refresh. Two concurrent 401s must not both spend the refresh
 * token — the second would be treated as reuse and invalidate the session.
 */
let refreshLock: Promise<{ access: string; refresh?: string } | null> | null = null

async function refreshTokens(access: string, refresh: string) {
  if (!refreshLock) {
    refreshLock = (async () => {
      try {
        const r = await fetch(`${AUTH_SERVICE_URL}account/refresh/token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: refresh, accessToken: access }),
          cache: "no-store",
        })
        const j = await r.json().catch(() => null)
        if (!j?.state || !j?.data?.accessToken) return null
        return { access: j.data.accessToken as string, refresh: j.data.refreshToken as string | undefined }
      } catch {
        return null
      } finally {
        // Release on the next tick so concurrent callers share this result.
        setTimeout(() => (refreshLock = null), 0)
      }
    })()
  }
  return refreshLock
}

async function forward(req: Request, path: string[]) {
  const target = resolve(path)
  if (!target) {
    return NextResponse.json({ state: false, message: "Unknown service." }, { status: 404 })
  }

  const jar = await cookies()
  let access = jar.get(ACCESS_COOKIE)?.value ?? ""
  const refresh = jar.get(REFRESH_COOKIE)?.value ?? ""
  let rotated: { access: string; refresh?: string } | null = null

  // Refresh proactively when we can see the token is spent.
  if (access && refresh && isExpired(access)) {
    rotated = await refreshTokens(access, refresh)
    if (rotated) access = rotated.access
  }

  const url = new URL(req.url)
  const qs = url.search
  // Bytes, not text — multipart bodies (e.g. the org-logo upload) carry binary
  // file content that a text round-trip would corrupt.
  const body =
    req.method === "GET" || req.method === "HEAD"
      ? undefined
      : Buffer.from(await req.arrayBuffer().catch(() => new ArrayBuffer(0)))

  // Forward the org-context header used by member-management endpoints (X-OTAG)
  // and the Idempotency-Key required by the invitation API. The proxy otherwise
  // strips arbitrary client headers.
  const otag = req.headers.get("x-otag")
  const idempotencyKey = req.headers.get("idempotency-key")

  const call = (token: string) =>
    fetch(`${target.base}${target.rest}${qs}`, {
      method: req.method,
      headers: {
        "Content-Type": req.headers.get("content-type") ?? "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(otag ? { "X-OTAG": otag } : {}),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body,
      cache: "no-store",
    })

  let upstream: Response
  try {
    upstream = await call(access)
  } catch {
    return NextResponse.json(
      { state: false, message: "We couldn't reach the service. Is it running?" },
      { status: 502 },
    )
  }

  // Reactive refresh: the token may have been revoked or expired mid-flight.
  if (upstream.status === 401 && refresh && !rotated) {
    rotated = await refreshTokens(access, refresh)
    if (rotated) {
      try {
        upstream = await call(rotated.access)
      } catch {
        /* fall through with the 401 */
      }
    }
  }

  const text = await upstream.text().catch(() => "")
  const res = new NextResponse(text, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/json",
    },
  })

  if (rotated) {
    res.cookies.set(ACCESS_COOKIE, rotated.access, cookieOptions(ACCESS_MAX_AGE))
    if (rotated.refresh) res.cookies.set(REFRESH_COOKIE, rotated.refresh, cookieOptions(REFRESH_MAX_AGE))
  }
  return res
}

type Ctx = { params: Promise<{ path: string[] }> }

export async function GET(req: Request, ctx: Ctx) {
  return forward(req, (await ctx.params).path)
}
export async function POST(req: Request, ctx: Ctx) {
  return forward(req, (await ctx.params).path)
}
export async function PUT(req: Request, ctx: Ctx) {
  return forward(req, (await ctx.params).path)
}
export async function PATCH(req: Request, ctx: Ctx) {
  return forward(req, (await ctx.params).path)
}
export async function DELETE(req: Request, ctx: Ctx) {
  return forward(req, (await ctx.params).path)
}
