"use client"

import { useEffect } from "react"
import { Loader2 } from "lucide-react"
import { ROUTES, navPath } from "@/services/service"

/**
 * Single sign-out landing.
 *
 * A launched app (e.g. Siba HR) sends the user here to log out: because the app
 * runs on the PORTAL's session, ending it must clear the portal cookie, not just
 * the app's local session. This page does that same-origin (so the httpOnly
 * cookie is sent and cleared without any CORS dance) and then drops the user on
 * the portal login — where "log out" is expected to land.
 *
 * It also stops the launch loop: with the portal session gone, the app's
 * no-session bounce can no longer silently sign the user back in.
 */
export default function LogoutPage() {
  useEffect(() => {
    void (async () => {
      try {
        await fetch(ROUTES.logout, { method: "POST", cache: "no-store" })
      } catch {
        /* best-effort — clear-and-continue even if the call fails */
      }
      window.location.replace(navPath("/login"))
    })()
  }, [])

  return (
    <div className="app-textured grid min-h-screen place-items-center p-6">
      <div className="text-center">
        <Loader2 className="text-link mx-auto mb-3 size-7 animate-spin" />
        <p className="text-ink-muted text-sm">Signing you out…</p>
      </div>
    </div>
  )
}
