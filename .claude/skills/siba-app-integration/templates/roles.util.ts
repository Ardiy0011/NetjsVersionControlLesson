import axios from "axios";
import { TENANT_SLOT, getToken, getUserData, sesGet, sesSet } from "./sessionAdapter";

/** ADAPT: your app's own backend, the one that owns roles for this tenant. */
const APP_BACKEND_URL = process.env.REACT_APP_APP_BACKEND_URL || "http://localhost:5000/";

/**
 * This app's OWN roles, read from its backend rather than from the access token.
 *
 * ── Why this file exists ─────────────────────────────────────────────────────
 * Roles used to come out of the JWT: the auth server stamped each one as its own
 * CLAIM KEY and a shared utility read them straight off the token. That works
 * when one identity store owns one application. It does not survive this app
 * becoming a SaaS sub-application, where each organization must grant its own
 * people access to its own modules without an operator editing anything in the
 * auth server.
 *
 * So authorization moved here. The token still answers "who is this person" —
 * authentication is unchanged; this answers "what may they do here".
 *
 * ── Deliberately mirrors entitlements.util.ts, with ONE inversion ────────────
 * Same shape: fetch once after the session exists, cache in session storage,
 * read synchronously afterwards (route objects and the main menu evaluate their
 * gates at import time and cannot await).
 *
 * The inversion is the failure mode, and it is the most important line in this
 * file: entitlements FAIL OPEN — hasEntitlement returns true when codes were
 * never fetched, so a portal blip cannot strip a paying customer's modules.
 * Roles FAIL CLOSED. An unknown role set grants nothing.
 *
 * They differ because the questions differ. "Did the organization pay for this"
 * defaults to yes when unknown, because the alternative punishes a paying
 * customer for someone else's outage. "May this person do this" defaults to NO
 * when unknown, because the alternative hands an unknown user the run of the
 * application. Do not "fix" this asymmetry by matching the entitlements pattern.
 */

const STORE_KEY = "siba-app-roles"; // { roles, permissions, fetchedAt }
const TTL_MS = 5 * 60 * 1000;

/** The shape api/MyAccess returns inside its envelope. */
interface MyAccess {
  roles: string[];
  permissions: string[];
  organizationHasNoRoleAssignments: boolean;
}

interface StoredAccess {
  roles: string[];
  permissions: string[];
  fetchedAt: number;
}

function readStore(): StoredAccess | null {
  try {
    const raw = sesGet(STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.roles)) return null;
    return parsed as StoredAccess;
  } catch {
    return null;
  }
}

function writeStore(roles: string[], permissions: string[]): void {
  sesSet(STORE_KEY, JSON.stringify({ roles, permissions, fetchedAt: Date.now() }));
}

/**
 * True when this organization has nobody holding any role at all.
 *
 * Distinct from "this user has no roles", which is ordinary. Zero assignments
 * across the whole tenant means provisioning never seeded an owner — nobody can
 * grant anything, because the screens that would fix it are themselves behind a
 * role. Surfaced so the UI can say so instead of showing an empty application.
 */
let organizationHasNoRoleAssignments = false;

export function isOrganizationMissingRoleAssignments(): boolean {
  return organizationHasNoRoleAssignments;
}

/**
 * Fetches this user's roles and permissions and caches them in session storage.
 *
 * Call right after the session is established (login, portal handoff, org
 * selection) and on window focus — the same points refreshEntitlements() is
 * called from. Everything downstream reads synchronously.
 */
export async function refreshRoles(): Promise<string[]> {
  const orgId = sesGet(TENANT_SLOT);
  const token = getToken();
  if (!orgId || !token) return getRoleList();

  try {
    // X-OTAG selects the tenant, exactly as the API layer does for every other
    // call. Sent explicitly because this module uses axios directly rather than
    // going through the RTK base query — the gates need this resolved before the
    // store exists.
    const res = await axios.get(`${APP_BACKEND_URL}api/MyAccess`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        "X-OTAG": `${orgId}`,
      },
    });

    const data: MyAccess | undefined = res.data?.state ? res.data?.data : undefined;
    if (!data) return getRoleList();

    // Nobody in this organization holds anything yet, which means it was
    // provisioned but never set up. Claim it now rather than showing the owner an
    // empty application they have no way to fix from inside — the screens that
    // would fix it are themselves behind a role.
    //
    // The server refuses this the instant any assignment exists, so it runs once
    // per organization and is a no-op on every later sign-in.
    if (data.organizationHasNoRoleAssignments) {
      const seeded = await bootstrapAccess();
      if (seeded.length) return seeded;
    }

    organizationHasNoRoleAssignments = Boolean(data.organizationHasNoRoleAssignments);
    writeStore(data.roles ?? [], data.permissions ?? []);
    return data.roles ?? [];
  } catch {
    // 401/403 mean this session cannot answer the question — NOT that the user
    // holds nothing. Keeping the last known-good set stops a token blip from
    // emptying the menu mid-session. Anything else is treated the same way: there
    // is no status here that definitively means "holds no roles", because a user
    // with none still gets a 200 carrying an empty list.
    return getRoleList();
  }
}

/**
 * Claims the first administrator of this organization.
 *
 * Called automatically by refreshRoles() when the server reports that nobody in
 * the organization holds any role — i.e. the owner has just arrived from the
 * portal for the first time. The server takes the user id from the token and
 * ignores anything we send about identity; the display details are for naming
 * the person who claimed it.
 *
 * Returns the seeded role names, or [] if the claim was refused (already set up,
 * or someone else got there first) so the caller falls back to a normal read.
 */
async function bootstrapAccess(): Promise<string[]> {
  const token = getToken();
  const orgId = sesGet(TENANT_SLOT);
  if (!token || !orgId) return [];

  const user: any = getUserData();

  try {
    const res = await axios.post(
      `${APP_BACKEND_URL}api/MyAccess/bootstrap`,
      {
        userEmail: user.email ?? user.userEmail ?? user.emailAddress ?? "",
        userName: user.fullName ?? user.userFullname ?? user.userName ?? user.name ?? "",
      },
      {
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "X-OTAG": `${orgId}`,
        },
      }
    );

    const data: MyAccess | undefined = res.data?.state ? res.data?.data : undefined;
    if (!data) return [];

    organizationHasNoRoleAssignments = false;
    writeStore(data.roles ?? [], data.permissions ?? []);
    return data.roles ?? [];
  } catch {
    // A refusal here is normal and not an error worth surfacing: two tabs signing
    // in at once means the second one loses the race, and the first has already
    // seeded everything the second is about to read.
    return [];
  }
}

/**
 * The user's role names, for the route and menu gates.
 *
 * Returns [] — never null — when nothing has been fetched, which walls every
 * gated module. That is the fail-closed default described at the top of this
 * file, and it is why refreshRoles() must complete before the first render for a
 * signed-in user (session storage carries it across reloads within the tab).
 *
 * Triggers a background refresh once the cached copy is older than the TTL.
 */
export function getRoleList(): string[] {
  const stored = readStore();
  if (!stored) return [];
  if (Date.now() - stored.fetchedAt > TTL_MS) void refreshRoles();
  return stored.roles ?? [];
}

/**
 * The user's grants as "{DomainKey}:{PermissionKey}" strings, e.g.
 * "HR.Settings.Employee:CREATE". For call sites needing finer detail than a role
 * name — the RBAC screens themselves, mainly, and button-level control.
 */
export function getPermissionList(): string[] {
  return readStore()?.permissions ?? [];
}

/**
 * Whether the user holds a specific "{Domain}:{Permission}" grant.
 * Case-insensitive: domain constants are dotted PascalCase while permission keys
 * are upper case, and no call site should have to remember which.
 */
export function hasPermission(domain: string, permission: string): boolean {
  const wanted = `${domain}:${permission}`.toLowerCase();
  return getPermissionList().some((grant) => grant.toLowerCase() === wanted);
}

/** Drops the cached copy. Call on sign-out so the next user starts clean. */
export function clearRoles(): void {
  organizationHasNoRoleAssignments = false;
  sesSet(STORE_KEY, "");
}
