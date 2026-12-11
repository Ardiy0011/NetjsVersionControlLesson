import "server-only"

import { DEFAULT_MAX_TOKENS, DEFAULT_MODEL, toProviderId } from "@/lib/ai/config"
import { fetchAiRuntimeConfig } from "@/lib/bff/ai-config"
import { anthropicProvider } from "@/lib/ai/providers/anthropic"
import { googleProvider } from "@/lib/ai/providers/google"
import { openaiProvider } from "@/lib/ai/providers/openai"
import { retrieve, type Article } from "@/lib/ai/knowledge"
import { AiError, type ChatMessage, type ChatProvider } from "@/lib/ai/types"

/**
 * Assembling the assistant: pick a model, give it the right few pages of the
 * manual, ask the question.
 */

/**
 * Provider id → adapter. THIS is the swap point the whole layer exists for:
 * moving to another vendor is a provider and a key on the admin screen, and
 * adding one is a file in ./providers plus a row here — no call site changes,
 * and in the first case no deployment either.
 */
const FACTORIES: Record<string, (model: string, key: string) => ChatProvider> = {
  google: googleProvider,
  anthropic: anthropicProvider,
  openai: openaiProvider,
}

/**
 * Build the provider from whatever an administrator has configured.
 *
 * Async because the configuration is a row in the subscription service now, not
 * an environment variable — see lib/bff/ai-config.ts, which caches it so this is
 * not a round-trip per message.
 */
export async function getProvider(): Promise<{ provider: ChatProvider; maxTokens: number }> {
  const config = await fetchAiRuntimeConfig()
  if (!config) {
    // One message for "never configured", "switched off" and "service
    // unreachable" alike. The distinction is in the server log; saying which
    // one it is out loud would tell any signed-in user whether a credential
    // exists, and none of the three is theirs to fix.
    throw new AiError(
      "No usable AI configuration from the subscription service",
      "The assistant isn't set up yet. An administrator can configure it in Platform admin.",
      503,
    )
  }

  const providerId = toProviderId(config.provider)
  return {
    provider: FACTORIES[providerId](config.model || DEFAULT_MODEL[providerId], config.apiKey),
    maxTokens: config.maxTokens || DEFAULT_MAX_TOKENS,
  }
}

/**
 * The standing instructions.
 *
 * Two rules carry most of the weight. "Only what's in the reference" is what
 * stops a general-purpose model inventing a Settings toggle that sounds
 * plausible and does not exist — the failure mode that makes a help assistant
 * worse than no help assistant, because the user then goes looking for it.
 * "Say when you don't know" is what makes the first rule survivable.
 *
 * The brevity instruction is not decoration either: this renders in a narrow
 * side panel, and six paragraphs there are unreadable.
 */
function systemPrompt(articles: Article[]): string {
  const reference = articles
    .map((a) => `### ${a.title}${a.url ? `\n(page: ${a.url})` : ""}\n${a.body}`)
    .join("\n\n---\n\n")

  return `You are the SibaApps assistant, built into the SibaApps portal. You help the person already signed in to use it.

HOW TO ANSWER
- Answer only from the REFERENCE below. It is the manual for this product.
- If the reference does not cover it, say so plainly and point them at the Help Center (/apps/help-center) or support. Never invent a page, button, setting or menu item — someone will go looking for it.
- Be brief. Two or three short paragraphs at most; this shows in a narrow side panel. Use a short list for steps.
- Name the page and link it as a path in brackets, like [/apps/invoices], when there is one. The panel turns those into links.
- Write plainly and in the second person. No preamble, no "great question", no sign-off.
- You cannot act on their behalf yet — no changing settings, cancelling, paying or inviting. Tell them where to do it themselves.
- You cannot see their account: not their organization, subscriptions, invoices, or role. If the answer depends on any of that, say which page shows it.
- Politely decline anything unrelated to SibaApps.

REFERENCE
${reference}`
}

/**
 * No `sources` list here on purpose.
 *
 * An earlier cut returned the retrieved articles so the panel could show them.
 * They are what RETRIEVAL matched, not what the answer used, and the difference
 * shows: ask something off-topic and the reply is a refusal under four confident
 * links to Subscriptions and My Apps. The assistant already cites pages inline
 * as [/apps/members], which the panel turns into links, and that citation is the
 * one the answer actually stands on.
 */
export type AssistantAnswer = {
  reply: string
  model: string
}

/**
 * Answer the latest question in a transcript.
 *
 * Retrieval keys off the last USER turn only. Folding the whole history in
 * sounds more thorough and is worse: by turn four the query is a bag of every
 * topic touched so far, and the retrieved articles drift away from what was
 * actually just asked. The history still goes to the model — it just does not
 * choose the reference pages.
 */
export async function answer(messages: ChatMessage[]): Promise<AssistantAnswer> {
  const lastUser = [...messages].reverse().find((m) => m.role === "user")
  if (!lastUser) {
    throw new AiError("No user message in transcript", "Ask me something first.", 400)
  }

  const articles = retrieve(lastUser.content)
  const { provider, maxTokens } = await getProvider()

  const result = await provider.complete({
    system: systemPrompt(articles),
    messages,
    maxTokens,
  })

  return { reply: result.text, model: result.model }
}
