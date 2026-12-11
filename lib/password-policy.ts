"use client"

/**
 * Client-side mirror of the auth service's Identity password policy — for
 * instant feedback only; the server remains authoritative (and additionally
 * rejects compromised/too-guessable passwords).
 *
 * Policy (AuthServer Program.cs): 12+ characters, at least one uppercase,
 * one lowercase, one digit, one non-alphanumeric, and 4+ unique characters.
 */

export interface PasswordRule {
  id: string
  label: string
  test: (v: string) => boolean
}

export const PASSWORD_RULES: PasswordRule[] = [
  { id: "length", label: "At least 12 characters", test: (v) => v.length >= 12 },
  { id: "upper", label: "An uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { id: "lower", label: "A lowercase letter", test: (v) => /[a-z]/.test(v) },
  { id: "digit", label: "A number", test: (v) => /\d/.test(v) },
  { id: "symbol", label: "A symbol (e.g. ! @ #)", test: (v) => /[^a-zA-Z0-9]/.test(v) },
  { id: "unique", label: "4 different characters", test: (v) => new Set(v).size >= 4 },
]

/** The first unmet rule's message, or null when the password passes. */
export function passwordPolicyError(v: string): string | null {
  const failed = PASSWORD_RULES.filter((r) => !r.test(v))
  if (failed.length === 0) return null
  return `Your password needs: ${failed.map((r) => r.label.toLowerCase()).join(", ")}.`
}

export function passwordMeetsPolicy(v: string): boolean {
  return PASSWORD_RULES.every((r) => r.test(v))
}
