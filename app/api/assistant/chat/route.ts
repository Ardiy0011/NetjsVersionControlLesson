import { NextResponse } from "next/server"
import { cookies } from "next/headers"

import { ACCESS_COOKIE } from "@/lib/bff/config"
import { isExpired } from "@/lib/bff/session"
import { answer } from "@/lib/ai/assistant"
import { AiError, type ChatMessage } from "@/lib/ai/types"

/**
 * The assistant's only endpoint.
 *
 * It exists so the model key never leaves the server. Calling the provider from
 * the browser would mean shipping the key to every visitor — the key is not a
 * per-user credential, so one person reading it from devtools can spend the
 * whole account's quota. Everything about this route follows from that: it is
 * the trust boundary, not a convenience wrapper.
 *
 * Sign-in is required for the same reason. The assistant answers questions
 * about a portal you must be signed in to use anyway, so gating it costs
 * nothing and stops an unauthenticated endpoint from being a free, anonymous
 * proxy to a paid model.
 *
 * There is no "is the assistant configured?" check here any more. That answer
 * lives in the subscription service now, and `answer()` raises a 503 AiError
 * with the right wording when it comes back empty — duplicating the test here
 * would mean a second place to keep the message in step, and it could only ever
 * guess.
 */

/** Ceilings, in the order someone would try to abuse them. */
const MAX_MESSAGE_CHARS = 2000
const MAX_TURNS = 20
/** Per signed-in session, per window. Generous for use, useless for scripting. */
const RATE_LIMIT = 20
const RATE_WINDOW_MS = 5 * 60 * 1000

/**
 * In-memory rate limit, keyed by the access token.
 *
 * Honest about what this is: per server instance and lost on restart, so behind
 * several instances the real ceiling is the limit times the instance count. It
 * is a brake on a runaway retry loop and on casual scripted abuse, not a quota
 * system. Move it to the subscription service if it ever needs to be one.
 */
const hits = new Map<string, { count: number; resetAt: number }>()

function rateLimited(key: string): boolean {
  const now = Date.now()
  const entry = hits.get(key)

  if (!entry || now > entry.resetAt) {
    hits.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS })
    // Opportunistic sweep — without it the map grows for the process's life.
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (now > v.resetAt) hits.delete(k)
    }
    return false
  }

  entry.count += 1
  return entry.count > RATE_LIMIT
}

const fail = (message: string, status: number) =>
  NextResponse.json({ state: false, message, data: null }, { status })

export async function POST(req: Request) {
  const jar = await cookies()
  const access = jar.get(ACCESS_COOKIE)?.value
  if (!access || isExpired(access)) {
    return fail("Sign in to use the assistant.", 401)
  }

  // The token is the rate-limit key, never logged and never returned. Its tail
  // is enough to tell sessions apart without holding the credential in a map.
  if (rateLimited(access.slice(-32))) {
    return fail("That's a lot of questions at once — give it a minute.", 429)
  }

  const body = (await req.json().catch(() => null)) as { messages?: unknown } | null
  const raw = Array.isArray(body?.messages) ? body.messages : null
  if (!raw || raw.length === 0) {
    return fail("Ask me something first.", 400)
  }

  // Validate rather than cast. This array is attacker-controlled and goes
  // straight into a paid request; an unchecked `content` is how a 2 MB body
  // becomes a 2 MB prompt.
  const messages: ChatMessage[] = []
  for (const item of raw.slice(-MAX_TURNS)) {
    const m = item as { role?: unknown; content?: unknown }
    if (m.role !== "user" && m.role !== "assistant") continue
    if (typeof m.content !== "string" || !m.content.trim()) continue
    messages.push({ role: m.role, content: m.content.slice(0, MAX_MESSAGE_CHARS) })
  }

  if (messages.length === 0) {
    return fail("Ask me something first.", 400)
  }

  try {
    const result = await answer(messages)
    return NextResponse.json({ state: true, message: "Success", data: result })
  } catch (err) {
    if (err instanceof AiError) {
      // err.message carries the upstream detail and stays server-side; only
      // userMessage is safe to return — see the note on AiError.
      console.error("[assistant]", err.message)
      return fail(err.userMessage, err.status)
    }
    console.error("[assistant] unexpected", err)
    return fail("The assistant is unavailable right now. Try again in a moment.", 502)
  }
}
