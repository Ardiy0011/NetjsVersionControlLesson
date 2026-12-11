import Link from "next/link"
import type { ReactNode } from "react"

/**
 * Minimal branded chrome for the payment pages (/pay/*). They live outside the
 * app shell because Hubtel redirects the customer to /pay/return and /pay/cancel
 * mid-flow.
 */
export function PayShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-textured flex min-h-screen flex-col">
      <header className="glass sticky top-0 z-10 w-full px-6 py-4">
        <div className="mx-auto flex max-w-lg items-center">
          <Link href="/apps" className="font-display text-ink text-base font-semibold tracking-tight">
            Siba<span className="text-link">Apps</span>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-lg">{children}</div>
      </main>
    </div>
  )
}
