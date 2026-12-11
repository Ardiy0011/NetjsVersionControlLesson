"use client"

import { useEffect, useState } from "react"
import { storage } from "@sibaui/core"

import { AppSidebar } from "@/components/app-sidebar"
import { sideBarType, type SidebarConfig, type SidebarNavItem } from "@/config/sidebar"
import { ensureOrgContext } from "@/lib/enter-app"
import { fetchOrgOverview } from "@/lib/org-management"
import { usePlatformAdmin } from "@/lib/platform-admin"
import type { UserOrganization } from "@/types/organization"

/**
 * The apps-area rail.
 *
 * A client component purely so the platform-admin rows can be decided in the
 * browser. Reading the cookie in the (server) layout would work too, but it
 * would make every page under /apps render on demand to add two links.
 *
 * Organization registration is reached through the first-run banner, the Account
 * page, or the subscribe-flow detour — not the sidebar.
 */
const navMain: SidebarNavItem[] = [
  { title: "My Apps", url: "/apps", icon: "dashboard", isActive: true },
  { title: "App Store", url: "/apps/store", icon: "folder" },
  // Sits next to the apps it reports on, not with billing: someone reaches for
  // it when an app won't open, and that thought starts at My Apps.
  { title: "Service health", url: "/apps/health", icon: "activity" },
  { title: "Subscriptions", url: "/apps/subscriptions", icon: "list-details" },
  { title: "Billing", url: "/apps/invoices", icon: "report" },
  { title: "Members", url: "/apps/members", icon: "users" },
  // Sits beside Members because the two answer adjacent questions — who is in the
  // organization, and which of them may open each per-seat app. Listed only for
  // Owners and Admins (see `useCanManageSeats`); the page still locks others out.
  { title: "Seats", url: "/apps/seats", icon: "users" },
  // Owner/admin control room — the page itself locks everyone else out.
  { title: "Organization", url: "/apps/organization", icon: "building" },
  // NOTE: /apps/register-organization stays routable (first-run banner CTA,
  // Account page, subscribe-flow detour) but is deliberately NOT in the nav.
]

/**
 * The platform-administrator entry point — ONE row, pinned to the top.
 *
 * It used to be two rows sitting under Service health. That was three separate
 * ways into the same console, and the rail said so: an operator scanning it saw
 * Service health, Platform admin and Tenant provisioning as peers when two of
 * them are pages the third already links to.
 *
 * Top of the list rather than in place: for the people who see this row at all,
 * it is the first thing they open, and everything below it is tenant-scoped
 * while this is not.
 *
 * `shield-user` resolves to an animated glyph, as most of the rail now does
 * (utils/animated-icons) — same colour, same 20px, same weight, they just move
 * on hover of their row. Three identifiers have no faithful animated twin and
 * keep their still glyph; that file says which and why.
 *
 * It lives UNDER /apps on purpose. These screens used to be their own route
 * group with their own rail, so opening one dropped the operator out of the
 * apps shell entirely. The old /system-admin URLs still resolve — they redirect
 * here.
 */
const navAdminEntry: SidebarNavItem = {
  title: "Platform admin",
  url: "/apps/admin",
  icon: "shield-user",
}

/**
 * Rows the Platform admin page already fronts, and which are therefore dropped
 * from an ADMIN's rail — not from anyone else's.
 *
 * Service health is a customer-facing page: every ordinary user keeps it. An
 * admin reaches the same page through the console, which also carries the
 * status and the attention count, so listing it twice buys nothing. Tenant
 * provisioning was never anyone else's row to begin with.
 *
 * Dropped from the LIST, not from the app: both stay registered as ghosts
 * below, so an admin who opens one still gets a properly labelled, highlighted
 * row instead of the rail going quiet.
 */
const ADMIN_ROLLUP = new Set(["/apps/health", "/apps/admin/provisioning"])

/** The admin rail: the console on top, minus what the console already fronts. */
function adminNav(items: SidebarNavItem[]): SidebarNavItem[] {
  return [navAdminEntry, ...items.filter((item) => !ADMIN_ROLLUP.has(item.url))]
}

/** Registered as ghosts for everyone — see `navGhosts`. */
const navAdminRoutes: SidebarNavItem[] = [
  navAdminEntry,
  { title: "Tenant provisioning", url: "/apps/admin/provisioning", icon: "database" },
  { title: "AI assistant", url: "/apps/admin/ai", icon: "settings" },
  // Service health is a permanent row for everyone EXCEPT admins, whose rail
  // rolls it up into the console. Registering it here too costs nothing — a
  // ghost is only consulted when no listed row claims the path — and without it
  // an admin who opens Service health gets a row labelled from the URL.
  { title: "Service health", url: "/apps/health", icon: "activity" },
]

/** Reachable, but deliberately not permanently listed — see SidebarConfig. */
const navGhosts: SidebarNavItem[] = [
  { title: "Account", url: "/apps/account", icon: "user-circle" },
  { title: "Settings", url: "/apps/settings", icon: "settings" },
  { title: "Register organization", url: "/apps/register-organization", icon: "building" },
  { title: "Request an app", url: "/apps/request", icon: "help" },
  { title: "Subscribe", url: "/apps/subscribe", icon: "list-details" },
  // Reached from the app bar's overflow menu. They have public twins at
  // /help-center, /privacy-policy and /terms-of-service for signed-out readers;
  // these are the in-shell copies, so the rail labels them properly instead of
  // falling back to a path-derived title.
  { title: "Help Center", url: "/apps/help-center", icon: "help" },
  { title: "Privacy Policy", url: "/apps/privacy-policy", icon: "shield-lock" },
  { title: "Terms of Service", url: "/apps/terms-of-service", icon: "file-description" },
]

const SEATS_URL = "/apps/seats"

/**
 * Whether the caller is an Owner or Admin of the current organization — for
 * rendering only, the seat endpoints enforce it. False until known, so a plain
 * user never sees the row flash in.
 */
function useCanManageSeats(): boolean {
  const [canManage, setCanManage] = useState(false)

  useEffect(() => {
    let cancelled = false

    void (async () => {
      // On a fresh tab `ouid` is empty until OrgContextBootstrap fills it, and
      // this may run first. Idempotent: returns at once when it is already set.
      await ensureOrgContext()
      const org = storage.getJsonSession("ouid") as UserOrganization | null
      if (cancelled || !org?.organizationId) return

      const { data } = await fetchOrgOverview(org.organizationId)
      if (!cancelled && data) setCanManage(data.myRole === "Owner" || data.myRole === "Admin")
    })()

    return () => {
      cancelled = true
    }
  }, [])

  return canManage
}

export function AppsSidebar() {
  const isPlatformAdmin = usePlatformAdmin()
  const canManageSeats = useCanManageSeats()

  const items = canManageSeats ? navMain : navMain.filter((item) => item.url !== SEATS_URL)

  const config: SidebarConfig = {
    user: { name: "User", email: "", avatar: "" },
    navMain: isPlatformAdmin ? adminNav(items) : items,
    // Registered as ghosts for everyone: a non-admin who lands on one by URL
    // still gets a properly labelled rail row rather than a path-derived guess,
    // and the page itself is what refuses them.
    navGhosts: [
      ...navGhosts,
      ...navAdminRoutes,
      ...(canManageSeats ? [] : navMain.filter((item) => item.url === SEATS_URL)),
    ],
  }

  return <AppSidebar variant={sideBarType} config={config} />
}
