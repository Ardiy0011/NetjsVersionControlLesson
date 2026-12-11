// Search/pagination for the /faq browser.
//
// The page renders its first result set server-side, but every keystroke and page
// change after that comes through here — the browser can't call the subscription
// service directly (server-only address), and re-running the whole server component
// for each character typed would be a heavier hop than this JSON one.
import { NextRequest, NextResponse } from "next/server"
import { fetchFaqPage } from "@/lib/landing"
import { peekVoterKey } from "@/lib/faq-voter"

/** Matches the backend's cap — asking for more just gets clamped there anyway. */
const MAX_PAGE_SIZE = 50

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams

  const pageSize = Number(params.get("pageSize") ?? 10)
  const page = Number(params.get("page") ?? 1)

  const result = await fetchFaqPage({
    search: params.get("search")?.trim() || undefined,
    category: params.get("category")?.trim() || undefined,
    sort: params.get("sort") === "helpful" ? "helpful" : undefined,
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
    pageSize:
      Number.isFinite(pageSize) && pageSize > 0 ? Math.min(Math.floor(pageSize), MAX_PAGE_SIZE) : 10,
    // Existing voters only — searching must never mint a key for someone who has
    // never voted, or every visitor would be tagged just for reading the page.
    voterKey: await peekVoterKey(),
  })

  if (!result) {
    return NextResponse.json(
      { success: false, message: "We couldn't load the questions. Please try again." },
      { status: 502 },
    )
  }

  return NextResponse.json({ success: true, ...result })
}
