import { redirect } from "next/navigation"

/**
 * Legacy /dashboard entry — the portal's home is My Apps. This file was an
 * empty placeholder (which broke production builds); nav configs still link
 * here, so keep the path alive as a redirect.
 */
export default function DashboardPage() {
  redirect("/apps")
}
