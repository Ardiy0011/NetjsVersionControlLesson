import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { ACCESS_COOKIE } from "@/lib/bff/config"
import { isExpired, sessionFromToken } from "@/lib/bff/session"

/** The current render-only session, derived from the httpOnly cookie. */
export async function GET() {
  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value

  if (!access || isExpired(access)) {
    return NextResponse.json({ state: false, message: "Not signed in.", data: null }, { status: 401 })
  }

  return NextResponse.json({
    state: true,
    message: "Success",
    data: sessionFromToken(access),
  })
}
