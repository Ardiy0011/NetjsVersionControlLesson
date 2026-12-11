import "server-only"

import { cookies } from "next/headers"
import { ACCESS_COOKIE } from "@/lib/bff/config"
import { isExpired, sessionFromToken } from "@/lib/bff/session"

/**
 * Who is voting on an FAQ answer.
 *
 * The FAQ lives on the marketing site, where almost every visitor is anonymous —
 * so "one vote per user" cannot key off a user id. Instead the server mints an
 * opaque identifier into an httpOnly cookie the first time someone votes, and the
 * subscription service deduplicates on that. httpOnly matters: a key readable from
 * JS could be rewritten in the console to vote again, which is the whole thing the
 * key exists to prevent.
 *
 * When a session cookie IS present the account wins instead, so a signed-in person
 * gets one vote across every device they use rather than one per browser.
 *
 * Neither form is proof of identity — clearing cookies gets you a new vote. That's
 * the accepted ceiling for feedback nobody has to log in to leave; the backend's
 * per-IP hourly cap is what bounds the damage.
 */

/** Cookie holding the anonymous voter key. Not readable from the browser. */
export const VOTER_COOKIE = "siba_faq_voter"

/** A year — long enough that a returning visitor stays the same voter. */
const VOTER_MAX_AGE = 60 * 60 * 24 * 365

export type FaqVoter = {
  /** The dedupe key the backend stores. */
  voterKey: string
  /** Set only for signed-in voters, recorded for admin traceability. */
  userId: string | null
  /**
   * True when `voterKey` was generated for this request and the caller still has
   * to write the cookie. Read paths ignore it — only the vote route persists a key,
   * so merely reading the FAQ never marks a visitor.
   */
  isNew: boolean
}

/**
 * Resolve the current voter, minting an anonymous key if there isn't one yet.
 * Callers that write (the vote route) must persist `voterKey` via {@link voterCookie}
 * when `isNew` is set.
 */
export async function resolveVoter(): Promise<FaqVoter> {
  const jar = await cookies()

  // A live session outranks the cookie: it identifies the person, not the browser.
  const token = jar.get(ACCESS_COOKIE)?.value
  if (token && !isExpired(token)) {
    const userId = sessionFromToken(token)?.userId
    if (userId) return { voterKey: `user:${userId}`, userId, isNew: false }
  }

  const existing = jar.get(VOTER_COOKIE)?.value
  if (existing) return { voterKey: existing, userId: null, isNew: false }

  return { voterKey: crypto.randomUUID(), userId: null, isNew: true }
}

/**
 * Read the voter key without minting one. Used by the server-rendered pages, which
 * want to show a returning visitor their existing votes but must not hand a brand
 * new key to someone who has never voted.
 */
export async function peekVoterKey(): Promise<string | null> {
  const jar = await cookies()

  const token = jar.get(ACCESS_COOKIE)?.value
  if (token && !isExpired(token)) {
    const userId = sessionFromToken(token)?.userId
    if (userId) return `user:${userId}`
  }

  return jar.get(VOTER_COOKIE)?.value ?? null
}

/** Cookie descriptor for a newly minted anonymous voter key. */
export function voterCookie(voterKey: string) {
  return {
    name: VOTER_COOKIE,
    value: voterKey,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: VOTER_MAX_AGE,
  }
}
