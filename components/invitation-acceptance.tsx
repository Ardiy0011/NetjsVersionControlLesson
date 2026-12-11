"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  ShieldCheck,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { PASSWORD_RULES, passwordMeetsPolicy } from "@/lib/password-policy"
import { ROUTES } from "@/services/service"

/**
 * Invitation acceptance — the recipient side of the organization-invitation
 * flow, per the auth service's UI contract:
 *
 *  · The token arrives in the URL FRAGMENT (#mode=new|existing&token=…), is
 *    read once on mount, immediately stripped from the address bar, and lives
 *    only in component memory. It is never persisted or logged.
 *  · There is deliberately NO preview/prefill endpoint — the invitation is
 *    identified server-side by the token alone. New recipients only choose a
 *    password; existing recipients sign in freshly to accept.
 *  · Every invalid/expired/revoked/used case shows the same generic screen.
 *  · Success requires a fresh sign-in (the backend rotates the security stamp
 *    and revokes refresh tokens on acceptance).
 */

type Mode = "new" | "existing"
type Stage = "checking" | "invalid" | "form" | "done"

export function InvitationAcceptance() {
  const router = useRouter()
  // The token stays in a ref — never in state that could round-trip anywhere.
  const tokenRef = useRef<string | null>(null)
  const [mode, setMode] = useState<Mode | null>(null)
  const [stage, setStage] = useState<Stage>("checking")

  // New-user form
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  // Existing-user reauthentication form
  const [username, setUsername] = useState("")
  const [loginPassword, setLoginPassword] = useState("")

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // First client execution: pull mode+token from the fragment, then remove
    // the fragment before anything else can observe it.
    const fragment = new URLSearchParams(window.location.hash.slice(1))
    const m = fragment.get("mode")
    const t = fragment.get("token")
    history.replaceState(null, document.title, window.location.pathname)

    if ((m === "new" || m === "existing") && t) {
      tokenRef.current = t
      setMode(m)
      setStage("form")
    } else {
      setStage("invalid")
    }
  }, [])

  const clearSecrets = () => {
    setPassword("")
    setConfirm("")
    setLoginPassword("")
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || !tokenRef.current || !mode) return
    setError(null)

    if (mode === "new") {
      if (!passwordMeetsPolicy(password)) {
        setError("Your password doesn't meet the requirements below yet.")
        return
      }
      if (password !== confirm) {
        setError("The passwords don't match.")
        return
      }
    } else if (!username.trim() || !loginPassword) {
      setError("Enter your username and password to sign in.")
      return
    }

    setBusy(true)
    try {
      const res = await fetch(ROUTES.acceptInvitation, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "new"
            ? { mode, token: tokenRef.current, newPassword: password }
            : { mode, token: tokenRef.current, username: username.trim(), password: loginPassword },
        ),
      })
      const json = await res.json().catch(() => null)

      if (json?.state) {
        clearSecrets()
        setStage("done")
        // Fresh sign-in is mandatory after acceptance.
        setTimeout(() => router.push("/login"), 2600)
        return
      }

      if (res.status === 401 && json?.data?.reauthenticationRequired) {
        setLoginPassword("")
        setError(json?.message ?? "Please sign in again to accept this invitation.")
        return
      }

      // PasswordRejected carries the server's policy message; every other
      // failure is deliberately generic — don't try to distinguish.
      if (mode === "new" && json?.message && /password/i.test(String(json.message))) {
        setPassword("")
        setConfirm("")
        setError(String(json.message))
        return
      }

      clearSecrets()
      setStage("invalid")
    } catch {
      setError("We couldn't reach the server. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app-textured min-h-screen">
      <header className="glass sticky top-0 z-10 w-full px-6 py-4">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <span className="font-display text-ink text-base font-semibold tracking-tight">
            Siba<span className="text-link">Apps</span>
          </span>
          <Link
            href="/login"
            className="text-ink-muted hover:text-link text-sm transition-colors duration-200"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-6 py-10">
        {stage === "checking" && (
          <div className="glass-card p-10 text-center">
            <Loader2 className="text-link mx-auto size-6 animate-spin" />
          </div>
        )}

        {/* One generic screen for every invalid/expired/revoked/used case. */}
        {stage === "invalid" && (
          <div className="glass-card p-10 text-center" role="alert">
            <div className="bg-alert/10 text-alert mx-auto mb-4 grid size-14 place-items-center rounded-full">
              <AlertCircle className="size-6" />
            </div>
            <h1 className="font-display text-ink mb-2 text-lg font-semibold">
              This invitation can&apos;t be used
            </h1>
            <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm leading-relaxed">
              The link is invalid, expired, revoked, or has already been used. Ask your
              organization to send a fresh invitation.
            </p>
            <Button asChild variant="outline">
              <Link href="/login">Go to sign in</Link>
            </Button>
          </div>
        )}

        {stage === "done" && (
          <div className="glass-card animate-fadeInUp p-10 text-center" aria-live="polite">
            <div className="gradient-primary mx-auto mb-4 grid size-14 place-items-center rounded-full text-white">
              <Check className="size-7" />
            </div>
            <h1 className="font-display text-ink mb-2 text-xl font-semibold">
              Invitation accepted!
            </h1>
            <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
              Your membership is active. Taking you to the sign-in page…
            </p>
            <Loader2 className="text-link mx-auto size-5 animate-spin" />
          </div>
        )}

        {stage === "form" && mode === "new" && (
          <>
            <div className="mb-6 text-center">
              <div className="gradient-primary mx-auto mb-4 grid size-12 place-items-center rounded-md">
                <Building2 className="size-6 text-white" />
              </div>
              <h1 className="font-display text-ink text-2xl font-semibold">
                You&apos;ve been invited
              </h1>
              <p className="text-ink-muted mx-auto mt-2 max-w-md text-sm">
                Choose a password to activate your account. Your email address is already on the
                invitation — nothing else to fill in.
              </p>
            </div>

            <form onSubmit={submit} className="glass-card p-6" autoComplete="off">
              <div className="grid gap-4">
                <div>
                  <Label htmlFor="inv-password" className="text-ink mb-1.5 block text-sm font-medium">
                    Password <span className="text-alert">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="inv-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      maxLength={256}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Choose a strong password"
                      className="border-outline bg-surface-lowest pr-10"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="text-ink-muted hover:text-ink absolute top-1/2 right-3 -translate-y-1/2"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="inv-confirm" className="text-ink mb-1.5 block text-sm font-medium">
                    Confirm password <span className="text-alert">*</span>
                  </Label>
                  <Input
                    id="inv-confirm"
                    type={showPassword ? "text" : "password"}
                    value={confirm}
                    maxLength={256}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Repeat your password"
                    className="border-outline bg-surface-lowest"
                    autoComplete="new-password"
                  />
                </div>

                {/* Live policy checklist — mirrors the server rules. */}
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5" aria-label="Password requirements">
                  {PASSWORD_RULES.map((rule) => {
                    const ok = rule.test(password)
                    return (
                      <li
                        key={rule.id}
                        className={cn(
                          "flex items-center gap-1.5 text-xs transition-colors duration-200",
                          ok ? "text-success" : "text-ink-muted",
                        )}
                      >
                        <Check className={cn("size-3.5 shrink-0", !ok && "opacity-30")} />
                        {rule.label}
                      </li>
                    )
                  })}
                </ul>
              </div>

              {error && (
                <div
                  className="bg-alert/10 text-alert mt-4 flex items-start gap-2 rounded-md p-3 text-xs"
                  role="alert"
                  aria-live="assertive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" disabled={busy} className="btn-siba-primary mt-5 w-full border-0">
                {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                Activate my account
              </Button>

              <p className="text-ink-muted mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed">
                <ShieldCheck className="size-3.5" />
                Your password is yours alone — nobody in the organization can see it.
              </p>
            </form>
          </>
        )}

        {stage === "form" && mode === "existing" && (
          <>
            <div className="mb-6 text-center">
              <div className="gradient-primary mx-auto mb-4 grid size-12 place-items-center rounded-md">
                <LogIn className="size-6 text-white" />
              </div>
              <h1 className="font-display text-ink text-2xl font-semibold">
                Join with your existing account
              </h1>
              <p className="text-ink-muted mx-auto mt-2 max-w-md text-sm">
                This invitation is for an account that already exists. Sign in to confirm it&apos;s
                you and accept the invitation.
              </p>
            </div>

            <form onSubmit={submit} className="glass-card p-6" autoComplete="off">
              <div className="grid gap-4">
                <div>
                  <Label htmlFor="inv-username" className="text-ink mb-1.5 block text-sm font-medium">
                    Username <span className="text-alert">*</span>
                  </Label>
                  <Input
                    id="inv-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="you@example.com"
                    className="border-outline bg-surface-lowest"
                    autoComplete="username"
                  />
                </div>
                <div>
                  <Label htmlFor="inv-login-password" className="text-ink mb-1.5 block text-sm font-medium">
                    Password <span className="text-alert">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="inv-login-password"
                      type={showPassword ? "text" : "password"}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Your account password"
                      className="border-outline bg-surface-lowest pr-10"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="text-ink-muted hover:text-ink absolute top-1/2 right-3 -translate-y-1/2"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div
                  className="bg-alert/10 text-alert mt-4 flex items-start gap-2 rounded-md p-3 text-xs"
                  role="alert"
                  aria-live="assertive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" disabled={busy} className="btn-siba-primary mt-5 w-full border-0">
                {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                Sign in &amp; accept invitation
              </Button>

              <p className="text-ink-muted mt-3 text-center text-[11px] leading-relaxed">
                After accepting you&apos;ll sign in normally — your other sessions are signed out
                for safety.
              </p>
            </form>
          </>
        )}
      </main>
    </div>
  )
}
