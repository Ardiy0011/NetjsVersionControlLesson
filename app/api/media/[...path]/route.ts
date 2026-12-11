import { NextResponse } from "next/server"
import { SUBSCRIPTION_SERVICE_URL } from "@/lib/bff/config"

/**
 * Same-origin passthrough for admin-uploaded images.
 *
 *   /api/media/<file>  ->  <subscription service>/uploads/<file>
 *
 * Separate from /api/proxy for two reasons: that route reads the upstream body
 * with `.text()`, which corrupts binary, and it attaches the session token —
 * neither of which suits a public image. Serving these from our own origin also
 * means next/image needs no remotePatterns entry and no CORS is involved.
 *
 * Read-only by design: only GET and HEAD are exported, so this can never be used
 * to reach the upload endpoint (which is admin-only and lives under /api/media
 * on the service, not under /uploads).
 */

const MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // Uploads are GUID-named and never mutate.

async function forward(path: string[], method: "GET" | "HEAD") {
  // Uploaded file names are generated server-side as a bare GUID plus extension.
  // Rejecting anything else keeps this from being turned into a general-purpose
  // reader for the backend's filesystem or an SSRF hop.
  if (path.length !== 1 || !/^[A-Za-z0-9._-]+$/.test(path[0]) || path[0].includes("..")) {
    return new NextResponse(null, { status: 404 })
  }

  let upstream: Response
  try {
    upstream = await fetch(`${SUBSCRIPTION_SERVICE_URL}uploads/${path[0]}`, {
      method,
      next: { revalidate: MAX_AGE_SECONDS },
    })
  } catch {
    return new NextResponse(null, { status: 502 })
  }

  if (!upstream.ok) return new NextResponse(null, { status: upstream.status })

  const contentType = upstream.headers.get("content-type") ?? "application/octet-stream"
  // Never let the upstream talk us into rendering something as a document.
  if (!contentType.startsWith("image/")) return new NextResponse(null, { status: 404 })

  return new NextResponse(method === "HEAD" ? null : upstream.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": `public, max-age=${MAX_AGE_SECONDS}, immutable`,
      "X-Content-Type-Options": "nosniff",
    },
  })
}

type Ctx = { params: Promise<{ path: string[] }> }

export async function GET(_req: Request, ctx: Ctx) {
  return forward((await ctx.params).path, "GET")
}

export async function HEAD(_req: Request, ctx: Ctx) {
  return forward((await ctx.params).path, "HEAD")
}
