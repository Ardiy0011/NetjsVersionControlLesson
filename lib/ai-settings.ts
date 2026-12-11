"use client"

import { SUB } from "@/services/service"

/**
 * The assistant's configuration, as the Platform admin screen reads and writes it.
 *
 * Goes through the same-origin proxy, so the caller's token travels with it and
 * the subscription service enforces the platform-admin policy — this file is
 * convenience, never the gate.
 *
 * THE KEY IS NEVER FETCHED. The service does not return it to any browser, so
 * the form starts blank every time, and the only way to see what is installed is
 * `apiKeyHint` — the last four characters. That is also why an empty key on save
 * means "leave it alone" rather than "clear it": if blank meant clear, an
 * administrator editing only the model would take the assistant down.
 */

const ENDPOINT = `${SUB}api/ai-configuration`

/** Kept in step with the portal's adapters in lib/ai/providers. */
export const AI_PROVIDERS = [
  { id: "google", label: "Google Gemini", defaultModel: "gemini-3.6-flash" },
  { id: "anthropic", label: "Anthropic Claude", defaultModel: "claude-opus-5" },
  { id: "openai", label: "OpenAI", defaultModel: "gpt-4o" },
] as const

export type AiSettings = {
  provider: string
  model: string | null
  /** Whether a credential is stored. Drives "Configured" vs "Not configured". */
  hasApiKey: boolean
  /** Last four characters of the stored key, so you can tell WHICH one it is. */
  apiKeyHint: string | null
  maxTokens: number
  isEnabled: boolean
  updatedAt: string | null
  updatedBy: string | null
}

export type AiSettingsSave = {
  provider: string
  model: string
  /** Blank = keep the stored key. */
  apiKey: string
  clearApiKey: boolean
  maxTokens: number
  isEnabled: boolean
}

/** Null means denied or unreachable — never "not configured", which is a value. */
export async function fetchAiSettings(): Promise<AiSettings | null> {
  try {
    const res = await fetch(ENDPOINT, { headers: { "Content-Type": "application/json" } })
    const json = await res.json().catch(() => null)
    return json?.state && json.data ? (json.data as AiSettings) : null
  } catch {
    return null
  }
}

/** Saves, and hands back the service's own message so the screen can show it. */
export async function saveAiSettings(
  settings: AiSettingsSave,
): Promise<{ ok: boolean; message: string; data: AiSettings | null }> {
  try {
    const res = await fetch(ENDPOINT, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    })
    const json = await res.json().catch(() => null)

    if (!json?.state) {
      return {
        ok: false,
        // 403 has a specific cause worth naming — everything else is the
        // service's own wording, which is more accurate than a guess here.
        message:
          res.status === 403
            ? "Only platform administrators can change this."
            : (json?.message ?? "Couldn't save. Try again."),
        data: null,
      }
    }

    return { ok: true, message: "Saved.", data: (json.data as AiSettings) ?? null }
  } catch {
    return { ok: false, message: "Couldn't reach the server.", data: null }
  }
}
