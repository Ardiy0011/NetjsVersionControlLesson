// API route for "was this helpful?" votes on the landing page FAQ.
//
// Same-origin for the same reason as /api/contact: the subscription service's
// address is server-only, so the browser talks to us and we make the hop. This
// route additionally owns the voter cookie — the httpOnly key that enforces one
// vote per person. That has to live here rather than in the browser, because a
// key the page could read is a key the page could change.
import { NextRequest, NextResponse } from "next/server"
import { submitFaqVote } from "@/lib/landing"
import { resolveVoter, voterCookie } from "@/lib/faq-voter"

type VotePayload = {
  /** The question's slug. */
  slug?: string
  /** "helpful" | "not_helpful" — the same labels the backend stores. */
  rating?: string
}

export async function POST(request: NextRequest) {
  let body: VotePayload
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 })
  }

  const slug = body.slug?.trim()
  const rating = body.rating?.trim()

  if (!slug || (rating !== "helpful" && rating !== "not_helpful")) {
    return NextResponse.json(
      { success: false, message: "A question and a verdict are required" },
      { status: 422 },
    )
  }

  const voter = await resolveVoter()

  const { ok, message, result } = await submitFaqVote({
    slug,
    isHelpful: rating === "helpful",
    voterKey: voter.voterKey,
    userId: voter.userId,
    clientIp: clientIp(request),
  })

  if (!ok || !result) {
    return NextResponse.json(
      { success: false, message: message || "We couldn't record your feedback." },
      { status: 502 },
    )
  }

  const response = NextResponse.json({
    success: true,
    message,
    ...result,
  })

  // Only now, once the vote is actually on record, does the visitor get a key —
  // so browsing the FAQ without voting leaves no cookie behind.
  if (voter.isNew) response.cookies.set(voterCookie(voter.voterKey))

  return response
}

/** The visitor's address, as seen through whatever proxy sits in front of us. */
function clientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first
  }
  return request.headers.get("x-real-ip")
}
