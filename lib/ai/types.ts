/**
 * The seam every model sits behind.
 *
 * Deliberately the smallest surface that answers a help question: a system
 * prompt, a transcript, a token ceiling, text back. No streaming, no tool
 * calling, no provider-specific block types. Anything a provider can do beyond
 * this is invisible here on purpose — the moment this interface grows a field
 * that only one vendor has, swapping the model stops being a config change and
 * becomes a rewrite, which is the exact thing it exists to prevent.
 *
 * When the assistant later needs to DO things rather than explain them, that
 * arrives as a separate capability (an actions layer above this), not as
 * provider-shaped fields leaking into this type.
 */

export type ChatRole = "user" | "assistant"

export type ChatMessage = {
  role: ChatRole
  content: string
}

export type CompletionRequest = {
  /** Standing instructions. Rebuilt per request — see lib/ai/system-prompt. */
  system: string
  /** The transcript, oldest first. Must start with a user turn. */
  messages: ChatMessage[]
  maxTokens: number
}

export type CompletionResult = {
  text: string
  /** What actually served the request, for logging and the debug footer. */
  model: string
}

export type ChatProvider = {
  /** Matches the provider id stored by the admin screen and read at runtime. */
  id: string
  model: string
  complete(request: CompletionRequest): Promise<CompletionResult>
}

/**
 * A failure worth showing someone.
 *
 * `userMessage` is what the panel renders — never the upstream body, which can
 * carry the key back in an error string, quote internal endpoints, or run to
 * several hundred characters of JSON. The detail goes to the server log.
 */
export class AiError extends Error {
  constructor(
    message: string,
    readonly userMessage: string,
    readonly status: number = 502,
  ) {
    super(message)
    this.name = "AiError"
  }
}
