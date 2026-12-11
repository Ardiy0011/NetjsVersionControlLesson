"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { AlertCircle, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ROUTES } from "@/services/service"

/**
 * Re-launch an application from the portal.
 *
 * This is where a Siba app sends the user when its own session has expired (or
 * the browser was closed): the app doesn't own the sign-in, the portal does.
 *
 * The route is PROTECTED, so the flow falls out naturally:
 *   · portal session still valid → straight back into the app, no login;
 *   · portal session gone → middleware bounces to /login?returnUrl=/launch/{id},
 *     and after signing in the user is returned here and forwarded to the app.
 *
 * That is what makes "log in at the portal and get sent back where you came
 * from" work without the app having to reason about any of it.
 */
export default function RelaunchPage({ params }: { params: Promise<{ appId: string }> }) {
  const { appId } = use(params)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        // Resolves the destination AND stamps the siba_ctx handoff cookie.
        const res = await fetch(ROUTES.launch(appId), {
          headers: { "Content-Type": "application/json" },
        })
        const json = await res.json().catch(() => null)
        if (json?.state && json?.data?.url) {
          window.location.assign(json.data.url)
          return
        }
        setError(json?.message ?? "We couldn't open that application.")
      } catch {
        setError("We couldn't reach the server. Please try again.")
      }
    })()
  }, [appId])

  return (
    <div className="app-textured grid min-h-screen place-items-center p-6">
      {error ? (
        <div className="border-outline/60 bg-surface-lowest max-w-md rounded-xl border p-8 text-center">
          <div className="bg-alert/10 text-alert mx-auto mb-4 grid size-12 place-items-center rounded-full">
            <AlertCircle className="size-6" />
          </div>
          <h1 className="font-display text-ink mb-2 text-lg font-semibold">
            Couldn&apos;t open the application
          </h1>
          <p className="text-ink-muted mb-6 text-sm leading-relaxed">{error}</p>
          <Button asChild variant="outline">
            <Link href="/apps">Back to My Apps</Link>
          </Button>
        </div>
      ) : (
        <div className="text-center">
          <Loader2 className="text-link mx-auto mb-3 size-7 animate-spin" />
          <p className="text-ink-muted text-sm">Taking you to your application…</p>
        </div>
      )}
    </div>
  )
}
