import {
  TENANT_SLOT,
  clearUserSession,
  getToken,
  sesSet,
  setTokenResponse,
  setUserData,
} from "./sessionAdapter";

/**
 * Where the SibaSaaS portal lives. Its handoff endpoint is SAME-SITE with this
 * app (same registrable domain — the port is irrelevant), which is why the
 * browser sends the portal's session cookie on the credentialed request below.
 *
 * A base URL rather than a bare origin: in production the portal is mounted
 * under a path (/sibaapps), and every use below appends to it. Trailing slashes
 * are trimmed so a value written either way can't produce a double slash.
 */
const PORTAL_ORIGIN = (process.env.REACT_APP_SIBA_PORTAL_ORIGIN || "http://localhost:3000").replace(/\/+$/, "");

/** This app's mount path (e.g. "/sibaHrSaas"), from package.json "homepage". */
const APP_BASE = process.env.PUBLIC_URL || "";

/**
 * This app's id in the portal catalog, remembered from the first launch so we
 * can send the user back through the portal when the session dies. Falls back
 * to REACT_APP_SIBA_APP_ID for a cold start with no prior launch.
 */
const APP_ID_KEY = "siba-app-id";

/** One-shot guard so a failing handoff can't ping-pong between portal and app. */
const BOUNCE_KEY = "siba-portal-bounce";

/**
 * The SibaSaaS portal's cross-app launch context.
 *
 * Set as the `siba_ctx` cookie by the portal BFF right before it redirects the
 * browser here. It is context, NOT credentials — the app still establishes its
 * own session; the context only removes the org-selection step and tells us
 * which organization to fetch entitlements for.
 */
export interface SibaLaunchContext {
  organizationId: string;
  userId: string;
  userName?: string;
  applicationId: string;
  issuedAt: string;
}

/** Reads and decodes the portal's `siba_ctx` handoff cookie. Null when absent/garbled. */
export function readSibaCtx(): SibaLaunchContext | null {
  const raw = document.cookie
    .split("; ")
    .find((c) => c.startsWith("siba_ctx="))
    ?.slice("siba_ctx=".length);
  if (!raw) return null;
  try {
    // base64url → base64, re-pad, decode
    const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "="));
    const ctx = JSON.parse(json) as SibaLaunchContext;
    return ctx.organizationId && ctx.applicationId ? ctx : null;
  } catch {
    return null;
  }
}

/** One-shot consume: read then expire, so a stale launch doesn't haunt later visits. */
export function consumeSibaCtx(): SibaLaunchContext | null {
  const ctx = readSibaCtx();
  if (ctx) document.cookie = "siba_ctx=; Max-Age=0; path=/";
  return ctx;
}

/**
 * Pre-auth boot step: make the launched organization the active tenant slot
 * (the same slot the organization selector writes, which the API layer sends as
 * X-OTAG) before the route/menu modules evaluate their gates.
 *
 * Only pre-seeds when no session token is active — an existing session's JWT is
 * scoped to its own org and must not be silently re-pointed; the sign-in
 * completion re-applies the context when a fresh session is established.
 */
export function applySibaLaunchContext(): SibaLaunchContext | null {
  const ctx = readSibaCtx();
  if (!ctx) return null;
  if (!getToken()) sesSet(TENANT_SLOT, ctx.organizationId);
  return ctx;
}

/**
 * Single sign-on for a portal launch.
 *
 * When the user arrives from the SibaSaaS portal (`siba_ctx` present) but has no
 * session here, exchange their existing PORTAL session for this app's session
 * instead of showing a login form — that exchange is the whole point of
 * launching from the portal.
 *
 * Returns true when a session was established. Failure is never fatal — the app
 * falls back to its own login page (or the portal bounce below).
 */
export async function hydrateSessionFromPortal(): Promise<boolean> {
  const ctx = readSibaCtx();
  if (!ctx) return false;

  // Remember which catalog app we are, so an expired session later knows which
  // app to ask the portal to re-launch.
  try {
    localStorage.setItem(APP_ID_KEY, ctx.applicationId);
  } catch {
    /* private mode — falls back to the env id */
  }

  if (getToken()) return true; // already signed in here

  try {
    const res = await fetch(`${PORTAL_ORIGIN}/api/auth/handoff`, {
      method: "GET",
      // Sends the portal's httpOnly session cookie (same-site).
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.state || !json?.data?.accessToken) return false;

    setTokenResponse(json.data);
    if (json.data.user) setUserData(json.data.user);

    // Pin the launched tenant. The launch context is deliberately NOT consumed
    // here — the sign-in completion finishes the same post-login sequence a
    // manual sign-in runs and consumes it there, so there is one code path.
    sesSet(TENANT_SLOT, ctx.organizationId);
    return true;
  } catch {
    return false;
  }
}

/** True when this app is mid-launch from the portal (session already applied). */
export function hasPortalHandoff(): boolean {
  return !!readSibaCtx() && !!getToken();
}

/** Decode the current JWT's payload claims, or null if it can't be read. */
function decodeTokenClaims(): Record<string, any> | null {
  const token = getToken();
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "=")));
  } catch {
    return null;
  }
}

/**
 * The caller's auth-service user id (the JWT `sid` claim).
 *
 * Stable for the life of the account and identical to the `userId` the portal
 * puts in `siba_ctx`, which makes it the one identifier this app can rely on
 * before it knows anything about its own domain records.
 */
export function authUserIdFromToken(): string | null {
  const claims = decodeTokenClaims();
  const id = claims?.sid ?? claims?.nameid ?? null;
  return id ? String(id) : null;
}

/**
 * The administrator-assigned code linking this account to an app-local record
 * (auth `Extenstion1` — note the spelling).
 *
 * Read from the TOKEN, not a profile DTO: the claim always rides with the
 * session, whereas the DTO may not serialize the field. Null when the account
 * simply isn't linked.
 */
export function assignedRecordCodeFromToken(): string | null {
  const claims = decodeTokenClaims();
  const code = claims?.extenstion1;
  return code ? String(code) : null;
}

/**
 * Drop a session whose token has already expired.
 *
 * An expired JWT is worse than none: the app would look signed in, then fail
 * every request. Clearing it makes the normal "no session" path apply, which
 * sends the user to the portal to sign in and come back.
 */
export function clearExpiredSession(): void {
  const claims = decodeTokenClaims();
  if (!claims) return;
  const exp = typeof claims.exp === "number" ? claims.exp * 1000 : 0;
  if (exp && Date.now() >= exp) sessionStorage.clear();
}

/**
 * Send the user to the portal to (re-)authenticate.
 *
 * This app does not own sign-in: when there is no usable session — expired,
 * signed out, or a browser restart — the portal is the place to log in. The
 * portal's /launch/{appId} route is protected, so it either bounces straight
 * back here (session still good) or logs them in first and THEN returns them
 * here. Returns false when we can't tell which app we are.
 */
export function redirectToPortalLogin(): boolean {
  let appId: string | null = null;
  try {
    appId = localStorage.getItem(APP_ID_KEY);
  } catch {
    /* ignore */
  }
  appId = appId || process.env.REACT_APP_SIBA_APP_ID || null;
  if (!appId) return false;

  window.location.assign(`${PORTAL_ORIGIN}/launch/${appId}`);
  return true;
}

/**
 * Log out — the SINGLE SIGN-OUT way.
 *
 * This app runs on the portal's session, so "log out" cannot just clear the
 * local session and return to this app's root: the portal cookie would still be
 * live, and the no-session bounce (redirectToPortalLogin) would immediately sign
 * the user straight back in. Instead we clear here, then hand off to the
 * portal's /logout, which ends the portal session and lands on the portal login.
 *
 * Call this from EVERY logout entry point in the app.
 */
export function redirectToPortalLogout(): void {
  try {
    clearUserSession();
  } catch {
    /* ignore — we're leaving for the portal regardless */
  }
  // Don't leave a launch marker behind that could re-trigger a bounce.
  try {
    sessionStorage.removeItem(BOUNCE_KEY);
  } catch {
    /* ignore */
  }
  window.location.assign(`${PORTAL_ORIGIN}/logout`);
}

/** This app's mount path, for building in-app absolute URLs. */
export function appBasePath(): string {
  return APP_BASE.replace(/\/+$/, "");
}

/** True if we've already tried bouncing to the portal this browser session. */
export function alreadyBounced(): boolean {
  return sessionStorage.getItem(BOUNCE_KEY) === "1";
}

export function markBounced(): void {
  sessionStorage.setItem(BOUNCE_KEY, "1");
}

export function clearBounced(): void {
  sessionStorage.removeItem(BOUNCE_KEY);
}

/** True when we know which catalog app we are, so a bounce can work at all. */
export function knowsAppId(): boolean {
  try {
    return !!(localStorage.getItem(APP_ID_KEY) || process.env.REACT_APP_SIBA_APP_ID);
  } catch {
    return !!process.env.REACT_APP_SIBA_APP_ID;
  }
}
