// Which FAQ answers this visitor has already rated.
//
// The landing page is statically revalidated, so it cannot read the voter cookie
// without going dynamic — the vote widgets therefore ask for the visitor's own
// verdicts here, once, after mount. An empty map is the correct answer for anyone
// who has never voted, and for anyone at all if the backend is unreachable: the
// worst case is a button that looks votable and gets politely refused.
import { NextResponse } from "next/server"
import { SUBSCRIPTION_SERVICE_URL } from "@/lib/bff/config"
import { peekVoterKey } from "@/lib/faq-voter"

export async function GET() {
  const voterKey = await peekVoterKey()

  // No key means no votes — don't bother the backend, and don't mint one either.
  if (!voterKey) return NextResponse.json({ success: true, votes: {} })

  try {
    const res = await fetch(
      `${SUBSCRIPTION_SERVICE_URL}api/faq/public/my-votes?voterKey=${encodeURIComponent(voterKey)}`,
      { headers: { "Content-Type": "application/json" }, cache: "no-store" },
    )
    const json = await res.json().catch(() => null)

    if (!res.ok || !json?.state || typeof json.data !== "object" || json.data === null)
      return NextResponse.json({ success: true, votes: {} })

    return NextResponse.json({ success: true, votes: json.data })
  } catch {
    return NextResponse.json({ success: true, votes: {} })
  }
}
