import "server-only"

import { AiError, type ChatProvider, type CompletionRequest } from "@/lib/ai/types"

/**
 * OpenAI, over Chat Completions.
 *
 * Selected by choosing "OpenAI" on Platform admin → AI assistant and saving an
 * `sk-…` key. Leave the model blank for `gpt-4o`. Included as the third adapter
 * mainly to keep the seam honest — a
 * "provider-agnostic" interface with one implementation is just that
 * implementation wearing a hat. Writing all three at once is what proved
 * `CompletionRequest` carries nothing Gemini-shaped.
 *
 * `base_url` is not configurable here on purpose. It is the usual way to point
 * at an OpenAI-compatible gateway (Azure, a local runner, a proxy), and it is
 * also the usual way a key ends up posted to somewhere nobody audited. Add it
 * as its own provider id when a real deployment needs one.
 */

const ENDPOINT = "https://api.openai.com/v1/chat/completions"

type OpenAiResponse = {
  choices?: { message?: { content?: string }; finish_reason?: string }[]
  model?: string
  error?: { message?: string; type?: string }
}

export function openaiProvider(model: string, apiKey: string): ChatProvider {
  return {
    id: "openai",
    model,

    async complete(request: CompletionRequest) {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          max_tokens: request.maxTokens,
          temperature: 0.3,
          // Unlike the other two, the system prompt is a leading MESSAGE here
          // rather than its own field.
          messages: [
            { role: "system", content: request.system },
            ...request.messages.map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
      })

      const json = (await res.json().catch(() => null)) as OpenAiResponse | null

      if (!res.ok) {
        const detail = json?.error?.message ?? `HTTP ${res.status}`
        throw new AiError(
          `OpenAI ${res.status}: ${detail}`,
          res.status === 401 || res.status === 403
            ? "The assistant's credentials were rejected. An administrator needs to check the API key."
            : "The assistant is having trouble reaching its model. Try again in a moment.",
          res.status === 429 ? 429 : 502,
        )
      }

      const text = (json?.choices?.[0]?.message?.content ?? "").trim()

      if (!text) {
        throw new AiError(
          `OpenAI returned no text (finish_reason=${json?.choices?.[0]?.finish_reason})`,
          "I didn't manage an answer to that. Try asking it a different way.",
          502,
        )
      }

      return { text, model: json?.model ?? model }
    },
  }
}
