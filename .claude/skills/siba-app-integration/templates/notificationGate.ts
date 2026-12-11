/**
 * A global mute switch for the toast/growl notifications the API layer fires on
 * every request.
 *
 * During a portal sign-in handoff the app fires a burst of background calls
 * (organizations, entitlements, roles, the app's own user record) before the user
 * has "arrived". Those calls succeeding or failing is an internal detail of
 * establishing the session — the user must never see a flurry of
 * success/"authorization"/DB error toasts flash by. Wrap that window with
 * `setNotificationsSuppressed`.
 *
 * It is deliberately a plain module-level flag, not React state: the API layer is
 * outside React and must read it synchronously on every call.
 */
let suppressed = false;

export function setNotificationsSuppressed(value: boolean): void {
  suppressed = value;
}

export function notificationsSuppressed(): boolean {
  return suppressed;
}

/* ── Wiring it into the API layer ─────────────────────────────────────────────

In your base query / axios interceptor, gate EVERY user-facing notification:

  import { notificationsSuppressed } from "../../../utils/notificationGate";

  const ShowErrorNotification   = (m: any) => !notificationsSuppressed() && RawShowErrorNotification(m);
  const ShowSuccessNotification = (m: any) => !notificationsSuppressed() && RawShowSuccessNotification(m);
  // …and the info / warning / growl variants

The handoff completion ends in a full window.location.assign navigation, which
re-boots the app with the mute back off — so normal in-app toasts are unaffected
and you never have to remember to turn it off.

While you are in this file, also fix the headers: build them PER REQUEST, because
the auth token and the active organization change AFTER this module loads (login,
org selection, portal handoff).

  const buildHeaders = (): Record<string, string> => ({
    accept: "application/json-patch+json",
    authorization: `Bearer ${getToken()}`,
    "X-OTAG": `${sesGet(TENANT_SLOT)}`,
  });

  const result = await axios({ url: baseUrl + url, method, data, headers: buildHeaders() });

*/
