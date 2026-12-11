import "server-only"

import { AiError, type ChatProvider, type CompletionRequest } from "@/lib/ai/types"

/**
 * Google Gemini, over the Generative Language REST API.
 *
 * Raw `fetch` rather than @google/generative-ai, and the same for the other two
 * adapters: each of these is one POST and one response shape, the whole point
 * of the layer is that they stay interchangeable, and three vendor SDKs pulled
 * in to send three JSON bodies is three dependency trees, three release
 * cadences and three sets of breaking changes for no capability we use.
 *
 * The key travels in the `x-goog-api-key` HEADER, not the `?key=` query
 * parameter the quickstarts show. Query strings end up in access logs, proxy
 * logs and error reports; a credential in a header does not.
 */

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models"

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: string }[] }
    finishReason?: string
  }[]
  promptFeedback?: { blockReason?: string }
  error?: { message?: string; status?: string }
}

export function googleProvider(model: string, apiKey: string): ChatProvider {
  return {
    id: "google",
    model,

    async complete(request: CompletionRequest) {
      const res = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          // Gemini calls the assistant role "model", and carries the system
          // prompt in its own field rather than as a leading turn.
          system_instruction: { parts: [{ text: request.system }] },
          contents: request.messages.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
          generationConfig: {
            maxOutputTokens: request.maxTokens,
            temperature: 0.3,
          },
        }),
      })

      const json = (await res.json().catch(() => null)) as GeminiResponse | null

      if (!res.ok) {
        // 401/403 here is nearly always the key: absent, from the wrong Google
        // project, or the Generative Language API not enabled on it. Say which
        // so nobody goes looking in the prompt.
        const detail = json?.error?.message ?? `HTTP ${res.status}`
        throw new AiError(
          `Gemini ${res.status}: ${detail}`,
          res.status === 401 || res.status === 403
            ? "The assistant's credentials were rejected. An administrator needs to check the API key."
            : "The assistant is having trouble reaching its model. Try again in a moment.",
          res.status === 429 ? 429 : 502,
        )
      }

      // A safety block returns 200 with no candidate at all — without this it
      // would surface as a blank reply and look like a bug.
      if (json?.promptFeedback?.blockReason) {
        throw new AiError(
          `Gemini blocked the prompt: ${json.promptFeedback.blockReason}`,
          "I can't answer that one. Try rephrasing, or ask me about the portal.",
          400,
        )
      }

      const text = (json?.candidates?.[0]?.content?.parts ?? [])
        .map((p) => p.text ?? "")
        .join("")
        .trim()

      if (!text) {
        throw new AiError(
          `Gemini returned no text (finishReason=${json?.candidates?.[0]?.finishReason})`,
          "I didn't manage an answer to that. Try asking it a different way.",
          502,
        )
      }

      return { text, model }
    },
  }
}
