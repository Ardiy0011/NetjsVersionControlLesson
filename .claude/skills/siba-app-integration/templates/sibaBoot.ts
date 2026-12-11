/**
 * Boot side-effects that must run BEFORE the App module graph loads.
 *
 * This module is imported FIRST in src/index.tsx. Route objects, the route index
 * and the main menu evaluate their role/entitlement gates at import time, so the
 * SibaSaaS portal launch context (`siba_ctx` cookie) has to be applied to the
 * tenant slot before any of those modules are executed.
 */
import { applySibaLaunchContext, clearExpiredSession, hydrateSessionFromPortal } from "./sibaCtx.util";

// A token left over from a finished session would fake being signed in and then
// 401 on every call — drop it so the portal sign-in path applies.
clearExpiredSession();

applySibaLaunchContext();

/**
 * Exchanges the user's existing PORTAL session for a session here when they
 * arrive from a launch, so they never see a login form.
 *
 * Deliberately stops at "authenticated": the rest of the sign-in sequence
 * (resolving the organization, entitlements, roles, the app's own user record,
 * the landing page) is the SAME code a manual login runs — see
 * handoff-completion.example.tsx — so there is one path through that logic,
 * not two.
 *
 * Awaited by index.tsx before the first render, so route and menu gates see the
 * session. Always resolves; with no launch in progress the app boots normally.
 */
export async function bootSibaSession(): Promise<void> {
  try {
    await hydrateSessionFromPortal();
  } catch {
    /* never block boot on the handoff */
  }
}

/* ── src/index.tsx ────────────────────────────────────────────────────────────

// MUST stay the first import: applies the SibaSaaS portal launch context
// (siba_ctx cookie) before the route/menu modules evaluate their gates.
import { bootSibaSession } from "./Application/utils/sibaBoot";

import * as React from "react";
import ReactDOM from "react-dom";
import { BrowserRouter } from "react-router-dom";
import App from "./Application/App";

// The path this app is mounted under — from package.json "homepage". It must
// match the path the app is actually served from (the IIS application name) or
// the hashed bundles 404 and the page renders blank.
const basename = process.env.PUBLIC_URL || "/";

// Rendering waits on the portal handoff: when the user arrives from SibaSaaS
// their session is exchanged FIRST, so the router and menu evaluate their gates
// against a real session — otherwise the app flashes its login page before the
// handoff completes. With no launch in progress this resolves immediately.
void bootSibaSession().finally(() => {
  ReactDOM.render(
    <React.StrictMode>
      <BrowserRouter basename={basename}>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
    document.getElementById("root")
  );
});

──────────────────────────────────────────────────────────────────────────────

Also in App.tsx — keep both caches tracking reality by refreshing on focus:

  useEffect(() => {
    void refreshEntitlements();
    void refreshRoles();
    const onFocus = () => { void refreshEntitlements(); void refreshRoles(); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

*/
