"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useRef, useState } from "react"
import { CheckCircle2, Loader2, MailWarning } from "lucide-react"

import { confirmEmail, resendConfirmation } from "@/lib/email-confirmation"

/**
 * Where the confirmation link in the signup email lands.
 *
 * The auth service's own endpoint answers JSON, so pointing the mail straight
 * at it showed people a raw response body. This page calls that endpoint and
 * reports the outcome — and, when the link has expired, sends a fresh one
 * without making the user go hunting.
 */
function ConfirmEmailInner() {
  const params = useSearchParams()
  const userId = params.get("userId") ?? ""
  const token = params.get("token") ?? ""

  const [phase, setPhase] = useState<"working" | "done" | "failed">("working")
  const [message, setMessage] = useState("")

  const [account, setAccount] = useState("")
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState("")

  // React 18 StrictMode mounts effects twice in dev; the token is single-use, so
  // a second call would report "invalid link" over a successful confirmation.
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    if (!userId || !token) {
      setPhase("failed")
      setMessage("That link is incomplete. Please use the button in your confirmation email.")
      return
    }

    void (async () => {
      const r = await confirmEmail(userId, token)
      setPhase(r.error ? "failed" : "done")
      setMessage(r.error ?? r.message ?? "")
    })()
  }, [userId, token])

  const requestNewLink = async () => {
    if (!account.trim() || resending) return
    setResending(true)
    setResent("")
    const r = await resendConfirmation(account.trim())
    setResending(false)
    setResent(r.error ?? r.message ?? "")
  }

  return (
    <main className="app-textured grid min-h-screen place-items-center p-6">
      <div className="glass-card animate-fadeInUp w-full max-w-md p-8">
        <div
          className={`mb-5 grid size-12 place-items-center rounded-md ${
            phase === "done" ? "bg-success/15" : phase === "failed" ? "bg-alert/15" : "bg-surface-high"
          }`}
        >
          {phase === "working" ? (
            <Loader2 className="text-link size-6 animate-spin" />
          ) : phase === "done" ? (
            <CheckCircle2 className="text-success size-6" />
          ) : (
            <MailWarning className="text-alert size-6" />
          )}
        </div>

        <h1 className="font-display text-ink mb-2 text-xl font-semibold tracking-tight">
          {phase === "working"
            ? "Confirming your email…"
            : phase === "done"
              ? "Email confirmed"
              : "We couldn't confirm that"}
        </h1>
        <hr className="gold-rule mb-4 w-16" />

        {message && <p className="text-ink-muted text-sm leading-relaxed">{message}</p>}

        {phase === "done" && (
          <Link
            href="/login"
            className="btn-siba-primary mt-6 inline-flex h-9 items-center rounded-md border-0 px-4 text-sm font-medium text-white"
          >
            Continue to sign in
          </Link>
        )}

        {phase === "failed" && (
          <div className="border-outline/60 mt-6 border-t pt-5">
            <p className="text-ink mb-3 text-sm font-medium">Send me a new link</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                placeholder="Username or email"
                className="border-outline bg-surface-low text-ink placeholder:text-ink-muted h-9 flex-1 rounded-md border px-3 text-sm"
              />
              <button
                type="button"
                onClick={requestNewLink}
                disabled={!account.trim() || resending}
                className="btn-siba-primary inline-flex h-9 shrink-0 items-center gap-2 rounded-md border-0 px-4 text-sm font-medium text-white disabled:opacity-50"
              >
                {resending && <Loader2 className="size-3.5 animate-spin" />}
                Send
              </button>
            </div>
            {resent && <p className="text-ink-muted mt-3 text-xs leading-relaxed">{resent}</p>}
            <p className="text-ink-muted mt-4 text-xs">
              <Link href="/login" className="text-link hover:underline">
                Back to sign in
              </Link>
            </p>
          </div>
        )}
      </div>
    </main>
  )
}

export default function ConfirmEmailPage() {
  // useSearchParams needs a Suspense boundary to keep the route statically shell-able.
  return (
    <Suspense
      fallback={
        <main className="app-textured grid min-h-screen place-items-center p-6">
          <Loader2 className="text-link size-6 animate-spin" />
        </main>
      }
    >
      <ConfirmEmailInner />
    </Suspense>
  )
}
