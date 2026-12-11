"use client"

import { useCallback, useEffect, useState } from "react"
import { Check, Copy, Fingerprint, Loader2, ShieldCheck, ShieldOff, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useNotifications } from "@/config/hooks/notification.hooks"
import {
  checkMfa,
  isWebAuthnSupported,
  listPasskeys,
  registerPasskey,
  setupMfa,
  toggleMfa,
  type MfaSetup,
} from "@/lib/webauthn"

/**
 * Account security — the enrolment side of the auth service's MFA (TOTP) and
 * passkey (WebAuthn) features. Sign-in verification lives on the login page;
 * this section turns the features on and off for the signed-in user.
 *
 * `flat` renders it as a hairline-headed settings section (no bordered card)
 * for settings-page layouts.
 */
export function SecuritySettings({ userName, flat = false }: { userName: string; flat?: boolean }) {
  const notifications = useNotifications()

  const [mfaEnabled, setMfaEnabled] = useState<boolean | null>(null)
  const [passkeys, setPasskeys] = useState<string[] | null>(null)

  const [setup, setSetup] = useState<MfaSetup | null>(null)
  const [setupOpen, setSetupOpen] = useState(false)
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState<"mfa" | "passkey" | "verify" | null>(null)
  const [copied, setCopied] = useState(false)

  // WebAuthn support can only be probed in the browser. Reading it during
  // render made the server say "unsupported" and the client say "supported",
  // which React reports as a hydration mismatch — so probe after mount.
  const [passkeysSupported, setPasskeysSupported] = useState(false)
  useEffect(() => {
    setPasskeysSupported(isWebAuthnSupported())
  }, [])

  const reload = useCallback(async () => {
    if (!userName) return
    const [enabled, keys] = await Promise.all([checkMfa(userName), listPasskeys()])
    setMfaEnabled(enabled)
    setPasskeys(keys)
  }, [userName])

  useEffect(() => {
    void reload()
  }, [reload])

  /** Start (or re-open) TOTP enrolment: QR + manual code + verify. */
  const beginMfaSetup = async () => {
    setBusy("mfa")
    const r = await setupMfa(userName)
    setBusy(null)
    if (r.error || !r.data) {
      notifications.error(r.error ?? "We couldn't start two-factor setup.")
      return
    }
    setSetup(r.data)
    setCode("")
    setSetupOpen(true)
  }

  /** Verify the code — the toggle flips MFA on (or off when already on). */
  const confirmToggle = async () => {
    if (code.trim().length !== 6) {
      notifications.error("Enter the 6-digit code from your authenticator app.")
      return
    }
    setBusy("verify")
    const r = await toggleMfa(userName, code.trim())
    setBusy(null)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    notifications.success(
      mfaEnabled ? "Two-factor authentication is off." : "Two-factor authentication is on.",
    )
    setSetupOpen(false)
    setSetup(null)
    setCode("")
    void reload()
  }

  const addPasskey = async () => {
    setBusy("passkey")
    const r = await registerPasskey(userName)
    setBusy(null)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    notifications.success("Passkey added — you can now sign in without a password.")
    void reload()
  }

  const copySetupCode = () => {
    if (!setup) return
    void navigator.clipboard?.writeText(setup.setUpCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <section className={flat ? undefined : "border-outline/70 bg-surface-lowest rounded-xl border p-5"}>
      {flat ? (
        <h2 className="font-display text-ink border-outline/50 border-b pb-2 text-lg font-semibold">
          Security
        </h2>
      ) : (
        <h3 className="text-ink flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="text-link size-4" />
          Security
        </h3>
      )}

      <div className={flat ? "mt-5 max-w-md space-y-2" : "mt-3 space-y-2"}>
        {/* MFA */}
        <div className="border-outline/60 flex items-center gap-3 rounded-lg border p-3">
          {mfaEnabled ? (
            <ShieldCheck className="text-success size-4 shrink-0" />
          ) : (
            <ShieldOff className="text-ink-muted size-4 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-ink text-sm font-medium">Two-factor authentication</p>
            <p className="text-ink-muted text-xs">
              {mfaEnabled === null
                ? "Checking…"
                : mfaEnabled
                  ? "On — a code is required at sign-in."
                  : "Add a second step when signing in."}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={busy !== null || mfaEnabled === null}
            onClick={
              mfaEnabled
                ? () => {
                    // Turning OFF also requires a current code — same modal, no QR.
                    setSetup(null)
                    setCode("")
                    setSetupOpen(true)
                  }
                : beginMfaSetup
            }
            className="h-8 shrink-0"
          >
            {busy === "mfa" ? <Loader2 className="size-3.5 animate-spin" /> : mfaEnabled ? "Turn off" : "Set up"}
          </Button>
        </div>

        {/* Passkeys */}
        <div className="border-outline/60 flex items-center gap-3 rounded-lg border p-3">
          <Fingerprint className="text-ink-muted size-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-ink text-sm font-medium">Passkeys</p>
            <p className="text-ink-muted text-xs">
              {passkeys === null
                ? "Checking…"
                : passkeys.length === 0
                  ? "Sign in with your device instead of a password."
                  : `${passkeys.length} passkey${passkeys.length === 1 ? "" : "s"} registered.`}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={busy !== null || !passkeysSupported}
            onClick={addPasskey}
            className="h-8 shrink-0"
            title={passkeysSupported ? undefined : "This browser doesn't support passkeys"}
          >
            {busy === "passkey" ? <Loader2 className="size-3.5 animate-spin" /> : "Add passkey"}
          </Button>
        </div>
      </div>

      {/* Enrolment / disable modal */}
      {setupOpen && (
        <div
          className="bg-ink/40 animate-fade-in fixed inset-0 z-50 grid place-items-center p-4 backdrop-blur-sm"
          onClick={() => setSetupOpen(false)}
        >
          <div
            className="bg-surface-lowest border-outline/60 animate-pop w-full max-w-sm rounded-2xl border p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-ink text-base font-semibold">
                {mfaEnabled ? "Turn off two-factor" : "Set up two-factor"}
              </h4>
              <button
                onClick={() => setSetupOpen(false)}
                aria-label="Close"
                className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-8 place-items-center rounded-md transition-colors duration-200"
              >
                <X className="size-4" />
              </button>
            </div>

            {!mfaEnabled && setup && (
              <>
                <p className="text-ink-muted mt-2 text-sm leading-relaxed">
                  Scan the QR code with your authenticator app, or enter the code manually:
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element -- QR data URL from the auth service */}
                <img
                  src={setup.barcodeImageUrl}
                  alt="Two-factor authentication QR code"
                  className="border-outline/60 mx-auto my-4 size-44 rounded-lg border bg-white p-2"
                />
                <button
                  onClick={copySetupCode}
                  className="bg-surface-high text-ink hover:bg-surface-high/70 mx-auto flex items-center gap-2 rounded-md px-3 py-1.5 font-mono text-xs break-all transition-colors duration-200"
                >
                  {setup.setUpCode}
                  {copied ? <Check className="text-success size-3.5 shrink-0" /> : <Copy className="size-3.5 shrink-0" />}
                </button>
              </>
            )}

            <p className="text-ink mt-4 mb-1.5 text-sm font-medium">
              Enter the 6-digit code to confirm
            </p>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="123456"
              className="border-outline bg-surface-low text-center font-mono tracking-[0.4em]"
            />

            <Button
              onClick={confirmToggle}
              disabled={busy === "verify"}
              className="btn-siba-primary mt-4 w-full border-0"
            >
              {busy === "verify" && <Loader2 className="mr-2 size-4 animate-spin" />}
              {mfaEnabled ? "Turn off two-factor" : "Turn on two-factor"}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
