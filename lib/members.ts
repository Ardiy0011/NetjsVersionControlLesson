"use client"

/**
 * Member-list parsing helpers for the invitation page (bulk emails / CSV).
 *
 * The old direct-provisioning path (create user + temp password via
 * `api/organization/user/management/create/user`) is retired — the endpoint
 * returns 410 Gone. Invitations now go through the invitation API in
 * `lib/org-management.ts`; only the parsing utilities live here.
 */

export interface InviteInput {
  firstName: string
  lastName: string
  email: string
  phone?: string
  gender?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const isEmail = (v: string) => EMAIL_RE.test(v.trim())

/** Split a textarea of emails (newlines/commas/semicolons) into unique valid emails. */
export function parseEmailList(text: string): string[] {
  const seen = new Set<string>()
  return text
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s && isEmail(s) && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
}

/**
 * Parse a members CSV. Accepts a header row with any of:
 * firstName, lastName, email, phone, gender (case/spacing-insensitive).
 * If there's no recognizable header, each row's first cell is treated as email.
 */
export function parseMembersCsv(text: string): InviteInput[] {
  const rows = text
    .split(/\r?\n/)
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => r.split(",").map((c) => c.trim().replace(/^"|"$/g, "")))
  if (rows.length === 0) return []

  const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "")
  const header = rows[0].map(norm)
  const known = ["firstname", "lastname", "email", "phone", "gender"]
  const hasHeader = header.some((h) => known.includes(h))
  const col = (name: string) => (hasHeader ? header.indexOf(name) : -1)
  const iFirst = col("firstname")
  const iLast = col("lastname")
  const iEmail = col("email")
  const iPhone = col("phone")
  const iGender = col("gender")

  const dataRows = hasHeader ? rows.slice(1) : rows
  const out: InviteInput[] = []
  const seen = new Set<string>()
  for (const r of dataRows) {
    const email = (iEmail >= 0 ? r[iEmail] : r[0]) ?? ""
    if (!isEmail(email) || seen.has(email.toLowerCase())) continue
    seen.add(email.toLowerCase())
    out.push({
      email,
      firstName: iFirst >= 0 ? (r[iFirst] ?? "") : "",
      lastName: iLast >= 0 ? (r[iLast] ?? "") : "",
      phone: iPhone >= 0 ? (r[iPhone] ?? "") : "",
      gender: iGender >= 0 ? (r[iGender] ?? "") : "",
    })
  }
  return out
}
