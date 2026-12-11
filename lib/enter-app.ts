"use client"

/**
 * Post-sign-in routing + org-context bootstrap.
 *
 * Product rule: a signed-in user goes STRAIGHT into the app. The org-select
 * page exists only for people who have registered organizations (it's a
 * company picker) — an individual with just their personal workspace never
 * sees it; they get the register-organization nudge inside the app instead
 * (announcement banner). Legal acceptance is no longer gated here — it's a
 * required checkbox on the signup / registration forms.
 */

import { storage } from "@sibaui/core"
import { isSafeReturnPath } from "@/lib/safe-path"
import { fetchIsPlatformAdmin } from "@/lib/platform-admin"
import {
  companyOrganizations,
  fetchMyOrganizations,
  personalWorkspace,
  switchOrganization,
  type MyOrganization,
} from "@/lib/organizations"

/** Scope the session to one org (re-mint token) and remember it for the UI. */
async function selectOrg(org: MyOrganization): Promise<void> {
  if (!org.isCurrent) await switchOrganization(org.organizationId)
  storage.setJsonSession("ouid", {
    organizationId: org.organizationId,
    organizationName: org.organizationName,
  })
}

/**
 * Where to go after a successful sign-in, in order of precedence:
 *   · an explicit returnUrl (the middleware's bounce) always wins
 *   · platform administrator → /apps/admin (the operator console)
 *   · has registered organization(s) → /org-select (pick which to enter)
 *   · individual (personal workspace only) → auto-select it → /apps
 *
 * There is deliberately NO "put me back where I was" step. One used to sit
 * second in this list, and it fought app switching: the usual reason to sign
 * out of a sub-app is to go and use a different one, and resuming dropped the
 * user straight back into the app they had just left. See lib/session.ts.
 */
export async function routeAfterSignIn(returnUrl?: string | null): Promise<string> {
  // Same-origin paths only. `returnUrl` arrives from the login page's query
  // string, so a crafted link like /login?returnUrl=//evil.com would otherwise
  // send the user off-site immediately AFTER they authenticate here — phishing
  // with the genuine domain in the address bar. An unsafe value is ignored, not
  // an error: the user simply gets the normal landing flow below.
  if (returnUrl && isSafeReturnPath(returnUrl)) return returnUrl

  /**
   * Platform administrators land in the operator console.
   *
   * Their first question at sign-in is "is anything broken", not "which of my
   * applications shall I open" — and every screen in there is platform-wide, so
   * which organization the token happens to be scoped to changes nothing about
   * what they see. Deliberately below returnUrl: that is explicit about where
   * the user was going, and it should not be overridden by a role.
   *
   * The org picker is skipped rather than lost. `OrgContextBootstrap` in the
   * apps layout fills the context from the token on arrival (it prefers the org
   * the session is already scoped to), so a later hop to My Apps still knows
   * which organization it is in.
   */
  if ((await fetchIsPlatformAdmin()) === true) return "/apps/admin"

  const orgs = (await fetchMyOrganizations()) ?? []
  if (companyOrganizations(orgs).length > 0) return "/org-select"

  const personal = personalWorkspace(orgs)
  if (personal) {
    try {
      await selectOrg(personal)
    } catch {
      /* the app still opens; pages degrade to their empty states */
    }
  }
  return "/apps"
}

/**
 * Ensure the app has an org context when arriving at /apps directly (fresh tab,
 * middleware bounce): sessionStorage is empty there even though the httpOnly
 * session is valid. Repopulates `ouid` from the caller's organizations —
 * preferring the org the token is already scoped to.
 */
export async function ensureOrgContext(): Promise<void> {
  const existing = storage.getJsonSession("ouid") as { organizationId?: string } | null
  if (existing?.organizationId) return

  const orgs = (await fetchMyOrganizations()) ?? []
  if (orgs.length === 0) return

  const current = orgs.find((o) => o.isCurrent)
  const pick = current ?? personalWorkspace(orgs) ?? orgs[0]
  try {
    await selectOrg(pick)
  } catch {
    /* non-fatal — pages show their empty states */
  }
}
