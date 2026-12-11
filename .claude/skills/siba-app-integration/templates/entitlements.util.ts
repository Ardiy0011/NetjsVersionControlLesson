import axios from "axios";
import { TENANT_SLOT, getToken, sesGet, sesSet } from "./sessionAdapter";

/**
 * The SibaSaaS portal — same base URL the session handoff uses. Trailing slashes
 * are trimmed so a value written either way can't produce a double slash.
 */
const PORTAL_ORIGIN = (process.env.REACT_APP_SIBA_PORTAL_ORIGIN || "http://localhost:3000").replace(/\/+$/, "");

/**
 * Subscription entitlements.
 *
 * Roles answer "may this person"; entitlements answer "did the organization pay
 * for it" — a route/menu item needs BOTH. Codes come from the subscription
 * service as `{urlSlug}.{module}` / `{urlSlug}.{module}.{feature}` strings.
 *
 * Deliberately mirrors the shape of the roles util so the route/menu gating
 * engine can read synchronously at module-evaluation time.
 */

const STORE_KEY = "siba-entitlements"; // { codes: string[], fetchedAt: number }
const TTL_MS = 5 * 60 * 1000; // matches the server-side entitlement cache window

/**
 * This application's `Application.UrlSlug` in the subscription catalog.
 *
 * Every emitted code is `{UrlSlug}.{module}`, so the slug is half of every
 * string this file compares. It is NOT a display name and NOT something to
 * guess — ask whoever created the catalog row, and copy it verbatim.
 *
 * Kept in ONE place and env-overridable because the slug is immutable in the
 * catalog once created: if the app is ever re-registered under a different slug,
 * this is a one-line change rather than a hunt through every gate.
 *
 * This is not hypothetical. Siba HR's live slug is "sibahr" while its route
 * objects and module rail were written against "hr.*" — nothing matched, and
 * every module walled with a SubscriptionWall no matter what the organization
 * had paid for.
 */
const APP_SLUG = (process.env.REACT_APP_SIBA_APP_SLUG || "myapp").toLowerCase(); // ADAPT

/**
 * Rewrites a requested code onto this app's actual slug.
 *
 * Call sites ask for things like "hr.payroll" — the leading segment is just
 * "this application", which they cannot know reliably and which the catalog
 * owns. Whatever they name it, we re-qualify against APP_SLUG, so a slug change
 * never means re-editing the gates. A bare module ("payroll") is accepted too.
 */
function qualify(code: string): string {
  const dot = code.indexOf(".");
  const modulePath = dot === -1 ? code : code.slice(dot + 1);
  return `${APP_SLUG}.${modulePath}`.toLowerCase();
}

/**
 * Fetches the organization's entitlement codes and caches them in session
 * storage. Call once right after the session is established (login / handoff /
 * org selection) and on window focus; everything downstream reads synchronously.
 */
export async function refreshEntitlements(): Promise<string[]> {
  const orgId = sesGet(TENANT_SLOT);
  const token = getToken();
  if (!orgId || !token) return getEntitlements() ?? [];
  try {
    // Asked of the PORTAL, not the subscription service directly.
    //
    // The subscription service returns entitlements as an encrypted, signed
    // bundle, and opening it needs keys that must never reach a browser —
    // anything this app holds is downloadable, and the signing key would let
    // anyone forge entitlements for modules they never bought. The portal is a
    // server, so it holds the keys, verifies the signature, checks the bundle's
    // expiry and hands back only the plain code list.
    //
    // Credentialed: the portal authenticates the call with its own session
    // cookie, which the browser sends because the two apps are same-site.
    const res = await axios.get(`${PORTAL_ORIGIN}/api/entitlements?app=${encodeURIComponent(APP_SLUG)}`, {
      withCredentials: true,
      headers: { Accept: "application/json" },
    });
    const codes: string[] = res.data?.state ? res.data.data?.codes ?? [] : [];
    sesSet(STORE_KEY, JSON.stringify({ codes, fetchedAt: Date.now() }));
    return codes;
  } catch (error: any) {
    // 400 (no active subscription — the [ValidSubscription] check) and 404
    // (unknown organization) are DEFINITIVE "entitled to nothing": store an
    // empty set so the gates wall.
    //
    // Everything else is transient and must NOT be read as "owns nothing":
    // 401/403 session or origin problems, 502 the bundle failed its signature or
    // expiry check, 503 the portal is missing its keys, and any network error.
    // Keeping the last known-good set means a portal blip doesn't strip a paying
    // customer's modules mid-session.
    const status = error?.response?.status;
    if (status === 400 || status === 404) {
      sesSet(STORE_KEY, JSON.stringify({ codes: [], fetchedAt: Date.now() }));
      return [];
    }
    return getEntitlements() ?? [];
  }
}

/**
 * Synchronous read for the route/menu engine.
 *
 * Returns null when entitlements were NEVER fetched this session — callers use
 * that to fail open (roles still gate) instead of bricking the whole app when
 * the portal is unreachable or the app is not yet provisioned.
 */
export function getEntitlements(): string[] | null {
  try {
    const raw = sesGet(STORE_KEY);
    if (!raw) return null;
    const { codes, fetchedAt } = JSON.parse(raw);
    if (Date.now() - fetchedAt > TTL_MS) void refreshEntitlements(); // refresh in background
    return codes ?? [];
  } catch {
    return null;
  }
}

/**
 * Is a module (or feature) covered by the organization's subscription?
 *
 * Satisfied by the exact code OR by a broader grant — "{slug}.payroll" covers
 * "{slug}.payroll.runs".
 *
 * Unknown entitlements (never fetched — e.g. pre-login, or the portal is down)
 * fail OPEN so the role engine remains the gate; a fetched-but-empty set fails
 * CLOSED (the organization paid for nothing). Do not "fix" that asymmetry.
 */
export function hasEntitlement(code: string): boolean {
  const codes = getEntitlements();
  if (codes === null) return true;

  // Re-qualified onto this app's real slug, and compared case-insensitively: the
  // catalog's EntitlementCode field is free text, so "Core" typed into the admin
  // form must still satisfy a gate written as "core".
  const wanted = qualify(code);
  return codes.some((raw) => {
    const c = raw.toLowerCase();
    return c === wanted || wanted.startsWith(`${c}.`);
  });
}
