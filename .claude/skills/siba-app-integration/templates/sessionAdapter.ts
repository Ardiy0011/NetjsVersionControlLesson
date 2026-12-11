/**
 * The ONE file you must edit.
 *
 * Every other template talks to your app's session through these five
 * operations, so the portal-integration code stays identical across apps and
 * only this shim differs. Siba HR's implementation (using `@siba/utilities`) is
 * shown in each comment — delete what doesn't apply.
 */

// ADAPT: your app's session helpers
// import { appStorage, tokenUtil, userManagementUtil } from "@siba/utilities";

/**
 * The session-storage slot holding the ACTIVE ORGANIZATION id.
 *
 * This is the value your API layer sends as the `X-OTAG` tenant header, and the
 * same slot your organization-selector writes. It must be one slot: the portal
 * handoff, a manual login and the selector all point at it.
 *
 * HR's is the opaque "xxx-xrg".
 */
export const TENANT_SLOT = "xxx-xrg"; // ADAPT

/** The slot holding the active organization's display NAME (optional). */
export const TENANT_NAME_SLOT = "brbg-bzbh"; // ADAPT

/** Current access token, or null/"" when there is no session. */
export function getToken(): string | null {
  // HR: return tokenUtil.getToken();
  return sessionStorage.getItem("access_token"); // ADAPT
}

/**
 * Store a LoginResult-shaped payload — `{ accessToken, refreshToken, ... }`.
 * The portal's /api/auth/handoff response is deliberately this exact shape, so
 * whatever your login screen already calls, call the same thing here.
 */
export function setTokenResponse(data: {
  accessToken: string;
  refreshToken?: string | null;
  [k: string]: unknown;
}): void {
  // HR: tokenUtil.setTokenReponse(data);
  sessionStorage.setItem("access_token", data.accessToken); // ADAPT
  if (data.refreshToken) sessionStorage.setItem("refresh_token", data.refreshToken);
}

/** Store the user record your app's profile and menus read. */
export function setUserData(user: unknown): void {
  // HR: userManagementUtil.setUserData(user);
  sessionStorage.setItem("xu", JSON.stringify(user)); // ADAPT
}

/** The stored user record, or {} — used only for display fields. */
export function getUserData(): Record<string, any> {
  // HR: return appStorage.sesGetJson("xu") ?? {};
  try {
    return JSON.parse(sessionStorage.getItem("xu") ?? "{}"); // ADAPT
  } catch {
    return {};
  }
}

/** Wipe the app's own session. Called before handing off to the portal logout. */
export function clearUserSession(): void {
  // HR: userManagementUtil.clearUserSession();
  sessionStorage.clear(); // ADAPT
}

/** Read a session-storage slot. */
export function sesGet(key: string): string | null {
  // HR: return appStorage.sesGet(key);
  return sessionStorage.getItem(key); // ADAPT
}

/** Write a session-storage slot. */
export function sesSet(key: string, value: string): void {
  // HR: appStorage.sesSet(key, value);
  sessionStorage.setItem(key, value); // ADAPT
}
