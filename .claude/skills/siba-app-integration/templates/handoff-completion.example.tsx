/**
 * The sign-in completion — annotated reference, not a drop-in file.
 *
 * This is the piece that must be adapted to YOUR app, because the whole point is
 * that it reuses your existing post-login helpers rather than introducing a
 * second sign-in path. In Siba HR it lives as a mount effect in Login.tsx.
 *
 * Why a component and not sibaBoot: RTK Query hooks (and most data-layer hooks)
 * only run inside React. Boot stops at "authenticated"; this finishes the job.
 */

import { useEffect, useState } from "react";
import styled from "styled-components";

import {
  alreadyBounced,
  clearBounced,
  consumeSibaCtx,
  hasPortalHandoff,
  knowsAppId,
  markBounced,
  readSibaCtx,
  redirectToPortalLogin,
} from "../utils/sibaCtx.util";
import { refreshEntitlements } from "../utils/entitlements.util";
import { refreshRoles } from "../utils/roles.util";
import { setNotificationsSuppressed } from "../utils/notificationGate";
import { TENANT_NAME_SLOT, TENANT_SLOT, getToken, sesSet } from "../utils/sessionAdapter";

// ADAPT: your app's own helpers — the SAME ones your manual login calls.
declare function getOrganisations(): Promise<Array<{ organizationId: string; organizationName?: string }>>;
declare function ensureAppUserRecord(): Promise<string | null>;
declare const AppLogo: string;

export default function LoginScreen() {
  /**
   * Show the clean splash — never the raw form — whenever this mount is going to
   * either COMPLETE a portal handoff or BOUNCE to the portal to sign in.
   *
   * Computed SYNCHRONOUSLY in the useState initializer so the login form isn't
   * painted for even a frame. A useEffect + setState here would flash the form,
   * which is exactly what the splash exists to prevent.
   */
  const [handoffInProgress] = useState<boolean>(() => {
    if (hasPortalHandoff()) return true; // completing a launch
    const noSession = !getToken() && !readSibaCtx();
    return noSession && !alreadyBounced() && knowsAppId(); // about to bounce
  });

  /**
   * Portal launch: finish signing the user in without ever showing this form.
   *
   * The session was already established at boot (sibaBoot exchanged the user's
   * portal session for ours). What remains is exactly the sequence a manual
   * sign-in runs — resolve the launched organization, pin the tenant slots, load
   * entitlements and roles, resolve the app's own user record — so we reuse the
   * very same helpers. The organization is known from the launch, so the selector
   * is never shown.
   *
   * When there is no session and no launch, this app doesn't own sign-in: bounce
   * to the portal, which logs the user in and sends them back here.
   */
  useEffect(() => {
    const ctx = readSibaCtx();

    if (!hasPortalHandoff()) {
      // No usable session here. Prefer the portal's login; fall back to this form
      // only if we can't tell which app to return to.
      if (!getToken() && !ctx) {
        if (!alreadyBounced()) {
          markBounced(); // one-shot: a failing handoff must not ping-pong
          if (redirectToPortalLogin()) return; // leaving the page
        }
      }
      return;
    }

    // A launch is in flight and we hold a token — complete it.
    clearBounced();
    // Mute the API layer's toasts: the calls below are how we ESTABLISH the
    // session, and their success/failure must not flash past the user.
    setNotificationsSuppressed(true);

    void (async () => {
      // Each step is guarded on its own: in a split environment some of these
      // calls hit a backend that rejects the token, and ONE failure must not
      // abort the whole completion — otherwise we'd navigate into the app
      // half-initialised (no tenant, no record flag) and the profile page crashes
      // on data that never loaded. We always finish in a coherent state.
      let recordId: string | null = null;

      try {
        let orgs: Array<{ organizationId: string; organizationName?: string }> = [];
        try {
          orgs = await getOrganisations();
        } catch (e) {
          console.error("Handoff: organizations lookup failed", e);
        }

        const launchedOrg = orgs.find((o) => o.organizationId === ctx!.organizationId);
        if (launchedOrg?.organizationId) {
          sesSet(TENANT_SLOT, `${launchedOrg.organizationId}`);
          sesSet(TENANT_NAME_SLOT, `${launchedOrg.organizationName ?? ""}`);
        } else if (ctx?.organizationId) {
          // Couldn't confirm membership (e.g. the org service rejected the token)
          // — still pin the launched tenant so X-OTAG is scoped rather than blank.
          sesSet(TENANT_SLOT, `${ctx.organizationId}`);
        }

        consumeSibaCtx(); // session established — a stale launch must not linger

        try {
          await refreshEntitlements();
          await refreshRoles();
        } catch (e) {
          console.error("Handoff: access load failed", e);
        }

        try {
          recordId = await ensureAppUserRecord();
        } catch (e) {
          console.error("Handoff: user record bootstrap failed", e);
        }
      } finally {
        // Always resolve the flag so the landing page renders a coherent view
        // (real profile OR an explicit empty state), never a half-built one.
        if (recordId) sessionStorage.removeItem("noAppUserRecord");
        else sessionStorage.setItem("noAppUserRecord", "true");

        // A FULL navigation, not a router push: it re-boots the app with
        // notifications un-muted and the gates re-evaluated against the now-loaded
        // entitlements and roles. Note PUBLIC_URL — dropping it throws the user
        // out of the app.
        window.location.assign(window.location.origin + process.env.PUBLIC_URL + "/UserProfile");
      }
    })();
    // Runs once on mount: the launch context is consumed inside.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Coming from the portal: show only a clean, BRANDED loader while the session
  // is finished (or while we bounce). No form, no toasts.
  if (handoffInProgress) {
    return (
      <SplashOverlay>
        {/* The import is a URL STRING. <AppLogo /> throws InvalidCharacterError. */}
        <img src={AppLogo} width={160} alt="Your App" />
        <Spinner />
        <div>Signing you in…</div>
      </SplashOverlay>
    );
  }

  return <>{/* the app's normal login form */}</>;
}

/**
 * Full-screen, in THIS app's own brand — logo, name, colours. It is the visual
 * bridge between the portal and the app: the user clicks a card in the portal and
 * should see this app receiving them. A generic grey spinner is not enough, and
 * skipping it is not an acceptable implementation of the handoff.
 */
const SplashOverlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  background: #ffffff; /* ADAPT: the app's brand background */
`;

const Spinner = styled.div`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 3px solid rgba(0, 0, 0, 0.12);
  border-top-color: #029bfa; /* ADAPT: the app's brand colour */
  animation: spin 0.8s linear infinite;
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

/* ── The manual-login path needs the same context ─────────────────────────────

A user can also arrive with siba_ctx but no portal session (the exchange failed,
or they signed out of the portal). Then the form IS shown — and the launched
organization must still win:

  const launchCtx = readSibaCtx();
  if (launchCtx) formData.organizationId = launchCtx.organizationId;  // scopes the JWT
  const loginResponse = await login(formData);
  // …then the same completion: pin tenant → consumeSibaCtx() → refreshEntitlements()
  //    → refreshRoles() → ensureAppUserRecord() → navigate.

Do NOT consume the cookie before calling login(): the MFA and selector detours
still need it after their redirects.

*/
