# The in-app assistant

A help assistant in the app bar (the sparkle, left of the notification bell). It
answers questions about SibaApps from a curated reference and points people at
the right page. It cannot act on anyone's behalf and cannot see their account.

## Where the pieces are

| Concern | File |
| --- | --- |
| Admin screen | [`app/apps/admin/ai/page.tsx`](../app/apps/admin/ai/page.tsx) |
| Reading the stored config | [`lib/bff/ai-config.ts`](../lib/bff/ai-config.ts) |
| Defaults (model, reply length) | [`lib/ai/config.ts`](../lib/ai/config.ts) |
| The provider-agnostic interface | [`lib/ai/types.ts`](../lib/ai/types.ts) |
| Vendor adapters | [`lib/ai/providers/`](../lib/ai/providers/) |
| What it's allowed to know | [`lib/ai/knowledge.ts`](../lib/ai/knowledge.ts) |
| Prompt assembly + retrieval | [`lib/ai/assistant.ts`](../lib/ai/assistant.ts) |
| The only endpoint | [`app/api/assistant/chat/route.ts`](../app/api/assistant/chat/route.ts) |
| The panel | [`components/assistant-panel.tsx`](../components/assistant-panel.tsx) |

## Configuration

**There is nothing to set in an environment file.** Provider, model, API key,
reply length and an on/off switch all live in the subscription service and are
edited from **Platform admin → AI assistant** (`/apps/admin/ai`).

The key is encrypted at rest (AES-256-GCM) and is never returned to a browser.
The admin screen is shown only the last four characters, so an operator can tell
*which* key is installed without being shown it. Leaving the key box empty on
save keeps the stored one — clearing is a separate, explicit action, because
"I only wanted to change the model" must never take the assistant down.

### How the portal reads the key back

The assistant answers for **every** signed-in user, so the portal needs the
credential while serving someone who must never see it. That rules out both a
role-gated endpoint (the user is not an admin) and an "any authenticated user"
endpoint (which would hand the key to anyone calling it through the proxy). So
there are two endpoints, and they are not interchangeable:

| Endpoint | Caller | Returns |
| --- | --- | --- |
| `GET api/ai-configuration` | platform admin, via the user proxy | everything **except** the key |
| `PUT api/ai-configuration` | platform admin, via the user proxy | saves; blank key = unchanged |
| `GET api/ai-configuration/runtime` | the portal's **server** | the key |

`runtime` is gated on `X-Siba-Service-Auth: {unixSeconds}.{HMAC-SHA256}`, signed
with `ENTITLEMENTS_SIGNING_KEY` — which both deployments **already share** for
entitlement payloads, so this adds no new secret to generate, distribute or
rotate. Two things make it safe: the portal's user proxy forwards only an
allowlist of headers, so a browser cannot smuggle this one through; and the
timestamp is inside the signed material, so a captured header expires in minutes
and cannot be edited to last longer.

The trade-off, stated plainly: compromise of the signing key now also yields the
assistant's API key. That is acceptable because the same key already signs
entitlement payloads gating paid functionality across every tenant — anyone
holding it can do far more damage than run up a model bill.

`lib/bff/ai-config.ts` caches the result for 60s, negatives included, so a chat
message is not a service round-trip and an unconfigured assistant does not
generate the request pattern of a working one.

## Switching model or provider

All from the admin screen — pick a provider, optionally name a model, paste that
vendor's key. No code change and no deployment; the next chat within a minute
uses it. [`lib/ai/assistant.ts`](../lib/ai/assistant.ts) maps the stored provider
id to an adapter and every call site goes through `ChatProvider`.

Leaving the model blank is the safer choice: the portal then uses its own default
for that provider, so when a vendor retires a model the fix ships in a release
rather than needing every deployment's database edited. That is not
hypothetical — `gemini-2.5-flash` now 404s with "no longer available to new
users".

To add a vendor: write `lib/ai/providers/<name>.ts` returning a `ChatProvider`,
add it to `FACTORIES` in `assistant.ts` and to `ProviderId` in `config.ts`. Three
adapters exist mainly to keep that seam honest — an interface with one
implementation is just that implementation wearing a hat.

The adapters use `fetch` rather than vendor SDKs: each is one POST and one
response shape, and three SDKs for that is three dependency trees and three sets
of breaking changes for no capability used. The Anthropic adapter is the one with
a real case for swapping in `@anthropic-ai/sdk` later — if the assistant ever
streams, caches prompts, or calls tools, that SDK carries all three.

## The knowledge boundary

`lib/ai/knowledge.ts` holds only what a customer could learn by using the portal
with a patient support agent beside them. Deliberately excluded, and not to be
added later "for better answers":

- service hostnames, ports, or which IIS application is which
- cookie names, token claims, or how the launch handoff works
- the provisioning message bus, exchange type, or routing keys
- anything an operator sees on `/apps/admin`, including failure reasons
- any key, connection string, or internal path

Not because the model would leak it deliberately — because every word in that
file is reachable by anyone who can type into the chat box. Treat it as a
published document.

## Why the endpoint looks the way it does

It exists so the key never leaves the server. Calling a provider from the browser
would ship the key to every visitor, and it is not a per-user credential — one
person reading it from devtools can spend the whole account's quota. Everything
else follows: sign-in required (so it isn't a free anonymous proxy to a paid
model), validated message array, per-session rate limit, and upstream error text
kept server-side (`AiError.userMessage` is the only thing returned).

The rate limit is in-memory and per instance, so behind several instances the
real ceiling is the limit times the instance count. It is a brake on runaway
retries and casual scripting, not a quota system.

## Not built yet

Taking actions — cancelling a subscription, sending an invitation, paying an
invoice. The system prompt tells the assistant to say so and hand the user the
page instead. When it does arrive it belongs *above* `ChatProvider` as its own
capability, not as provider-shaped fields in `CompletionRequest`; keeping that
interface minimal is what makes the model swappable.
