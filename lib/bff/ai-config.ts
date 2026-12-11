import "server-only"

import { createHmac } from "node:crypto"
import { SUBSCRIPTION_SERVICE_URL } from "@/lib/bff/config"

/**
 * Fetches the assistant's model and credential from the subscription service.
 *
 * The key used to be `AI_API_KEY` in this app's environment. It now lives in the
 * service, encrypted, and is set from Platform admin — so rotating it is a form
 * submission rather than a redeployment, and an administrator can see whether
 * one is installed without asking whoever last built the app.
 *
 * ── Why a signed header and not a bearer token ───────────────────────────────
 * The assistant answers for EVERY signed-in user, so this call happens while
 * serving someone who must never see the key. Forwarding their token would fail
 * (the endpoint is not theirs to call) and forwarding an admin's is not possible
 * — there is no admin in the request. So the PORTAL authenticates as itself.
 *
 * The signature uses `ENTITLEMENTS_SIGNING_KEY`, which this app and the service
 * already share for entitlement payloads. That is the point: a purpose-made
 * secret would be a third credential to generate, ship to two deployments and
 * keep in step, and the weakest of the two configurations would decide the
 * security of the whole thing.
 */

/** Matches `AiConfigurationController.ServiceAuthHeader`. */
const SERVICE_AUTH_HEADER = "X-Siba-Service-Auth"

/**
 * How long a fetched configuration is trusted before asking again.
 *
 * The cost of this being stale is bounded and boring: for up to a minute after
 * an administrator saves, some in-flight chats use the previous model or key.
 * The cost of NOT caching is a service round-trip on every message anyone sends,
 * to read a row that changes a few times a year.
 */
const CACHE_MS = 60_000

export type AiRuntimeConfig = {
  provider: string
  model: string | null
  apiKey: string
  maxTokens: number
}

let cached: { value: AiRuntimeConfig | null; at: number } | null = null

/**
 * `{unixSeconds}.{base64 HMAC-SHA256 of those seconds}`.
 *
 * The timestamp is inside the signed material, so it cannot be edited to extend
 * a captured header's life. The service refuses anything outside a few minutes
 * either side of its own clock.
 */
function signature(): string | null {
  const key = process.env.ENTITLEMENTS_SIGNING_KEY
  if (!key) return null
  const issued = Math.floor(Date.now() / 1000).toString()
  const mac = createHmac("sha256", Buffer.from(key, "base64")).update(issued).digest("base64")
  return `${issued}.${mac}`
}

/**
 * The current configuration, or null when the assistant is not set up, is
 * switched off, or the service cannot be reached.
 *
 * Null is deliberately one value for all three. The caller's only sensible
 * response is the same in every case — tell the user the assistant is
 * unavailable — and distinguishing them in the return type would invite a
 * message that leaks whether a credential exists.
 */
export async function fetchAiRuntimeConfig(): Promise<AiRuntimeConfig | null> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value

  const auth = signature()
  if (!auth) {
    console.error("[assistant] ENTITLEMENTS_SIGNING_KEY is not set; cannot read AI configuration.")
    return null
  }

  try {
    const res = await fetch(`${SUBSCRIPTION_SERVICE_URL}api/ai-configuration/runtime`, {
      headers: { "Content-Type": "application/json", [SERVICE_AUTH_HEADER]: auth },
      cache: "no-store",
    })
    const json = await res.json().catch(() => null)

    if (!json?.state || !json.data?.apiKey) {
      // Cache the negative too, at the same TTL. Without this, an unconfigured
      // assistant means every message anyone sends hits the service to be told
      // "no" again — the request pattern of a working feature, for one that is
      // switched off.
      cached = { value: null, at: Date.now() }
      if (json?.message) console.warn("[assistant] configuration unavailable:", json.message)
      return null
    }

    const value: AiRuntimeConfig = {
      provider: String(json.data.provider ?? "google"),
      model: json.data.model ? String(json.data.model) : null,
      apiKey: String(json.data.apiKey),
      maxTokens: Number(json.data.maxTokens) || 900,
    }
    cached = { value, at: Date.now() }
    return value
  } catch (e) {
    console.error("[assistant] could not reach the subscription service for configuration", e)
    return null
  }
}

/**
 * Drop the cache so the next chat picks up a save immediately.
 *
 * Called by the admin save route. Only clears THIS instance — behind several,
 * the others catch up within `CACHE_MS`, which is why the TTL stays short
 * rather than this being treated as proper invalidation.
 */
export function clearAiConfigCache(): void {
  cached = null
}
