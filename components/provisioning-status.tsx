"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { AlertTriangle, Check, CloudOff, Copy, Loader2, Mail, Settings2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { getCurrentUser } from "@/lib/current-user"
import {
  PROVISIONING_COPY,
  PROVISIONING_ETA_MINUTES,
  requestProvisioningEmail,
  useProvisioningPoll,
  type Provisioning,
  type ProvisioningState,
} from "@/lib/provisioning"

/**
 * The wait between "you've paid" and "your application works".
 *
 * The platform builds a dedicated database per tenant, so a paid subscription is
 * not a usable application — there is a real gap, and this is what stands in it.
 * Three rules it follows, all from the provisioning guide:
 *
 *  1. **No percentage, no ETA for the work itself.** The backend produces neither,
 *     and an invented number is a wrong number.
 *  2. **Never show `failureReason`.** It is operator text and can carry database
 *     errors; customers get the calm version, operators get the detail in the
 *     admin console.
 *  3. **Only promise the email once the platform has accepted the request to send
 *     it.** Until then the copy says "check back from My Apps" instead.
 */

/** The signed-in user's email, for the "we'll tell you when it's done" promise. */
function currentEmail(): string | null {
  const u = getCurrentUser() as { email?: string; userName?: string } | null
  const candidate = u?.email || u?.userName || ""
  return candidate.includes("@") ? candidate : null
}

export interface ProvisioningWatch {
  info: Provisioning | null
  state: ProvisioningState
  timedOut: boolean
  loading: boolean
  /** The address we've confirmed a notice will go to. Null = don't promise one. */
  notifyEmail: string | null
}

/**
 * Watches a subscription's provisioning AND registers the "email me when it's
 * ready" address, so the wait survives the customer closing the tab.
 *
 * Registration is attempted once per subscription, and only after the request row
 * exists — right after payment the outbox row can lag the subscription by an
 * instant, and a notify call before it lands has nothing to attach to.
 */
export function useProvisioningWatch(subscriptionId: string | null): ProvisioningWatch {
  const poll = useProvisioningPoll(subscriptionId)
  const [notifyEmail, setNotifyEmail] = useState<string | null>(null)
  const requested = useRef<string | null>(null)

  useEffect(() => {
    if (!subscriptionId) return
    if (requested.current === subscriptionId) return
    if (!poll.info) return // no request row yet — nothing to attach a notice to

    // Already registered server-side (a reload, or a second device).
    if (poll.info.notificationEmail) {
      requested.current = subscriptionId
      setNotifyEmail(poll.info.notificationEmail)
      return
    }
    // Settled before we could ask — there is nothing left to notify about.
    if (poll.info.isReady) return

    const email = currentEmail()
    if (!email) return
    requested.current = subscriptionId
    void (async () => {
      const err = await requestProvisioningEmail(subscriptionId, email)
      // Only promise what the platform accepted.
      if (!err) setNotifyEmail(email)
    })()
  }, [subscriptionId, poll.info])

  return { ...poll, notifyEmail }
}

/* ── The full-width panel (post-payment, pay-return, trial start) ──────────── */

export function ProvisioningPanel({
  watch,
  appName,
  onDone,
}: {
  watch: ProvisioningWatch
  /** What was bought — used in the copy when we know it. */
  appName?: string
  /** Rendered instead of the default "Go to My Apps" link when supplied. */
  onDone?: () => void
}) {
  const { state, timedOut, notifyEmail, info } = watch
  const what = appName ? `${appName}` : "your workspace"

  if (state === "READY") {
    return (
      <div className="text-center">
        <div className="bg-success/10 text-success mx-auto mb-4 grid size-14 place-items-center rounded-full">
          <Check className="size-7" />
        </div>
        <h2 className="font-display text-ink mb-2 text-xl font-semibold">
          {appName ? `${appName} is ready` : "Your workspace is ready"}
        </h2>
        <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
          Setup finished. You can open it now from My Apps.
        </p>
        <div className="flex justify-center gap-2">
          {onDone ? (
            <Button onClick={onDone} className="btn-siba-primary border-0">
              Done
            </Button>
          ) : (
            <Button asChild className="btn-siba-primary border-0">
              <Link href="/apps">Go to My Apps</Link>
            </Button>
          )}
        </div>
      </div>
    )
  }

  if (state === "FAILED") {
    return (
      <div className="text-center">
        <div className="bg-alert/10 text-alert mx-auto mb-4 grid size-14 place-items-center rounded-full">
          <AlertTriangle className="size-7" />
        </div>
        <h2 className="font-display text-ink mb-2 text-xl font-semibold">
          We couldn&apos;t finish setting up {what}
        </h2>
        <p className="text-ink-muted mx-auto mb-4 max-w-sm text-sm">{PROVISIONING_COPY.failed}</p>
        {info?.id && (
          <div className="flex justify-center">
            <SupportReference id={info.id} />
          </div>
        )}
        <div className="mt-6 flex justify-center gap-2">
          <Button asChild variant="outline">
            <Link href="/apps/help-center">Contact support</Link>
          </Button>
          <Button asChild className="btn-siba-primary border-0">
            <Link href="/apps">Go to My Apps</Link>
          </Button>
        </div>
      </div>
    )
  }

  // PROVISIONING — including after the hard stop, where we hand the wait to email.
  return (
    <div className="text-center">
      <div className="bg-link/10 text-link mx-auto mb-4 grid size-14 place-items-center rounded-full">
        {timedOut ? <Settings2 className="size-7" /> : <Loader2 className="size-7 animate-spin" />}
      </div>
      <h2 className="font-display text-ink mb-2 text-xl font-semibold">
        {timedOut ? "This is taking a little longer" : PROVISIONING_COPY.title}
      </h2>
      <p className="text-ink-muted mx-auto mb-5 max-w-md text-sm leading-relaxed">
        {appName
          ? `We're creating your dedicated ${appName} workspace. `
          : "We're creating your dedicated workspace. "}
        {timedOut
          ? "It's still being set up — nothing has gone wrong, and you can safely close this page."
          : "This usually takes a few minutes."}
      </p>

      <NotifyNote email={notifyEmail} className="mx-auto max-w-md justify-center text-left" />

      <div className="mt-6 flex justify-center gap-2">
        <Button asChild variant="outline">
          <Link href="/apps/subscriptions">View subscription</Link>
        </Button>
        <Button asChild className="btn-siba-primary border-0">
          <Link href="/apps">Go to My Apps</Link>
        </Button>
      </div>
    </div>
  )
}

/**
 * The notification promise. Splits on whether the platform actually accepted the
 * request to send one — promising a message that never arrives is worse than
 * telling someone to check back.
 */
export function NotifyNote({ email, className = "" }: { email: string | null; className?: string }) {
  return (
    <p className={`text-ink-muted flex items-start gap-2 text-xs leading-relaxed ${className}`}>
      <Mail className="text-link mt-0.5 size-3.5 shrink-0" />
      {email ? (
        <span>
          We&apos;ll email <span className="text-ink font-medium">{email}</span> within{" "}
          {PROVISIONING_ETA_MINUTES} minutes of it being ready — you can safely close this page.
        </span>
      ) : (
        <span>You can check back from My Apps in a few minutes.</span>
      )}
    </p>
  )
}

/** The provisioning id support will ask for, with a one-click copy. */
export function SupportReference({ id }: { id: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(id)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
      className="border-outline/60 bg-surface-low text-ink-muted hover:text-ink flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-[11px] transition-colors duration-200"
      title="Copy the reference support will ask for"
    >
      <Copy className="size-3" />
      {copied ? "Copied" : id}
    </button>
  )
}

/* ── The small, in-place card treatment (My Apps) ──────────────────────────── */

/**
 * The badge on an application card. Deliberately quiet and deliberately present:
 * hiding a card that is still being set up makes a customer who just paid think
 * their purchase failed.
 */
export function ProvisioningBadge({ state }: { state: ProvisioningState }) {
  if (state === "READY") return null

  if (state === "FAILED") {
    return (
      <span className="text-alert bg-alert/10 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium">
        <AlertTriangle className="size-3" />
        Setup failed
      </span>
    )
  }

  return (
    <span className="text-link bg-link/10 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium">
      <Loader2 className="size-3 animate-spin" />
      {PROVISIONING_COPY.short}
    </span>
  )
}

/**
 * The badge for an application the health poller has found unreachable.
 *
 * Sits beside ProvisioningBadge rather than inside it because the two mean different things to a
 * customer: provisioning is work in progress on their behalf, this is a fault on ours. Amber, not
 * red — the platform expects it back, and the recovery is automatic.
 */
export function OfflineBadge() {
  return (
    <span
      className="text-alert bg-alert/10 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium"
      title="This app isn't responding. It will become available again automatically once it recovers."
    >
      <CloudOff className="size-3" />
      Unavailable
    </span>
  )
}
