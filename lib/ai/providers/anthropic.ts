import "server-only"

import { AiError, type ChatProvider, type CompletionRequest } from "@/lib/ai/types"

/**
 * Anthropic Claude, over the Messages API.
 *
 * Selected by choosing "Anthropic Claude" on Platform admin → AI assistant and
 * saving an `sk-ant-…` key. Leave the model blank for `claude-opus-5` (the
 * default in lib/ai/config).
 *
 * `anthropic-version` is REQUIRED on every request and is a dated contract, not
 * a model version — `2023-06-01` is current and pinning it is what stops a
 * future API change altering these responses underneath us.
 *
 * Raw fetch, for the reason given in ./google — but this is the one adapter
 * with a real argument for swapping to a vendor SDK (@anthropic-ai/sdk) later:
 * if the assistant ever streams, uses prompt caching, or calls tools, the SDK
 * carries all three and hand-rolling them is not worth it. Today it sends one
 * JSON body and reads one back.
 */

const ENDPOINT = "https://api.anthropic.com/v1/messages"

type AnthropicResponse = {
  content?: { type?: string; text?: string }[]
  stop_reason?: string
  model?: string
  error?: { message?: string; type?: string }
}

export function anthropicProvider(model: string, apiKey: string): ChatProvider {
  return {
    id: "anthropic",
    model,

    async complete(request: CompletionRequest) {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: request.maxTokens,
          // Claude takes the system prompt as a top-level field, so the
          // transcript below is user/assistant turns only.
          system: request.system,
          messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      })

      const json = (await res.json().catch(() => null)) as AnthropicResponse | null

      if (!res.ok) {
        const detail = json?.error?.message ?? `HTTP ${res.status}`
        throw new AiError(
          `Anthropic ${res.status}: ${detail}`,
          res.status === 401 || res.status === 403
            ? "The assistant's credentials were rejected. An administrator needs to check the API key."
            : "The assistant is having trouble reaching its model. Try again in a moment.",
          res.status === 429 ? 429 : 502,
        )
      }

      // A safety refusal is a 200 with stop_reason "refusal" — check it before
      // reading content, which may be empty.
      if (json?.stop_reason === "refusal") {
        throw new AiError(
          "Anthropic declined the request",
          "I can't answer that one. Try rephrasing, or ask me about the portal.",
          400,
        )
      }

      const text = (json?.content ?? [])
        .filter((b) => b.type === "text")
        .map((b) => b.text ?? "")
        .join("")
        .trim()

      if (!text) {
        throw new AiError(
          `Anthropic returned no text (stop_reason=${json?.stop_reason})`,
          "I didn't manage an answer to that. Try asking it a different way.",
          502,
        )
      }

      return { text, model: json?.model ?? model }
    },
  }
}
