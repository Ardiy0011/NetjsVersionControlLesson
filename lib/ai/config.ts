import "server-only"

/**
 * Which model the assistant talks to, and with what credential.
 *
 * ── The key is NOT here ──────────────────────────────────────────────────────
 * It lives in the subscription service, encrypted, and is set from the AI
 * configuration screen in Platform admin. See lib/bff/ai-config.ts for how this
 * app reads it back, and docs/assistant.md for the whole picture.
 *
 * It used to be `AI_API_KEY` in this app's environment, which meant rotating it
 * was a redeployment and nobody outside the build could see whether one was even
 * set. What remains here are the DEFAULTS — the model to use when the stored
 * configuration names none, and the ceiling on a reply. Neither is a secret, so
 * both follow the house rule in lib/bff/config.ts and live in code.
 */

/** Providers with an adapter in ./providers. Adding one is a file plus a row. */
export type ProviderId = "google" | "anthropic" | "openai"

/**
 * Defaults per provider. Verified against the live Gemini endpoint on
 * 2026-08-30: `gemini-2.5-flash` now answers 404 with "no longer available to
 * new users — please update your code to use models/gemini-3.6-flash", so the
 * obvious-looking default would have failed every request on a working key.
 *
 * This is also why a stored configuration may leave the model blank: when a
 * vendor retires one, the fix ships here rather than needing every deployment's
 * database edited.
 */
export const DEFAULT_MODEL: Record<ProviderId, string> = {
  google: "gemini-3.6-flash",
  anthropic: "claude-opus-5",
  openai: "gpt-4o",
}

/**
 * Narrow whatever the service stored to a provider we can actually build.
 *
 * An unrecognised value means the stored row names an adapter this build does
 * not have — an older portal against a newer configuration. Falling back to the
 * default beats failing every chat, and the admin screen only ever offers the
 * three below.
 */
export function toProviderId(raw: string | null | undefined): ProviderId {
  const value = (raw ?? "").trim().toLowerCase()
  return value === "anthropic" || value === "openai" || value === "google" ? value : "google"
}

/** Fallback ceiling when the stored configuration has none. */
export const DEFAULT_MAX_TOKENS = 900
