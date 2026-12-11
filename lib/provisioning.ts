"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { apiPath, SUB as SUB_PROXY } from "@/services/service"

/**
 * Tenant provisioning — "is my application actually usable yet?".
 *
 * THE RULE THIS FILE EXISTS FOR: *"subscription is Active"* and *"the application
 * works"* are two different facts, and the second must never be inferred from the
 * first. The platform provisions one database per tenant, which takes seconds to
 * minutes, and a customer lands in that window on their very first visit — right
 * after paying, when they are most likely to be watching. Every launch affordance
 * gates on `isReady`, not on subscription status.
 *
 * See the subscription service's UI-Provisioning-Implementation-Guide.
 */

const SUB = () => SUB_PROXY

/** Backend `ProvisioningStatus` ints — frozen from the guide. */
export const ProvisioningStatus = {
  Pending: 0,
  Dispatched: 1,
  InProgress: 2,
  Ready: 3,
  Failed: 4,
} as const

/**
 * What a customer is shown. 0–2 collapse into one state on purpose: the
 * difference between "queued", "published to the bus" and "the application is
 * scaffolding" is operational detail, and three progress messages for one wait
 * teach a customer nothing while making them worry more. The raw `status` is kept
 * on the record for the admin console and for support.
 */
export type ProvisioningState = "PROVISIONING" | "READY" | "FAILED"

export interface Provisioning {
  /** The provisioning request id — what support asks for. */
  id: string
  organizationId: string
  organizationName: string
  subscriptionId: string
  applicationId: string
  applicationSlug: string
  /** Raw backend status (admin/diagnostics only). */
  status: number
  /** The single boolean the backend owns. Gate launches on this. */
  isReady: boolean
  /** OPERATOR-facing text — admin console only, never shown to a customer. */
  failureReason: string | null
  requestedAtUtc: string
  completedAtUtc: string | null
  /** Where the "your application is ready" notice will go, if one was requested. */
  notificationEmail: string | null
  notificationSent: boolean
}

/** How long the platform tells customers to expect to wait. One number, one place. */
export const PROVISIONING_ETA_MINUTES = 30

export const PROVISIONING_COPY = {
  title: "Setting up your workspace",
  /** Card subtitle — has to fit in a very small space. */
  short: "Setting up…",
  failedShort: "Setup failed — contact support",
  /** No percentage and no ETA for the *progress* — the backend produces neither. */
  body: `We're creating your dedicated workspace. This usually takes a few minutes, and we'll email you within ${PROVISIONING_ETA_MINUTES} minutes of it being ready — you can safely close this page.`,
  bodyNoEmail: `We're creating your dedicated workspace. This usually takes a few minutes — check back from My Apps shortly.`,
  failed:
    "We couldn't finish setting up your workspace. Our team has been notified and is on it — your subscription and payment are unaffected.",
} as const

/* ── Reading state ─────────────────────────────────────────────────────────── */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toProvisioning(d: any): Provisioning {
  return {
    id: String(d.id ?? ""),
    organizationId: String(d.organizationId ?? ""),
    organizationName: String(d.organizationName ?? ""),
    subscriptionId: String(d.subscriptionId ?? ""),
    applicationId: String(d.applicationId ?? ""),
    applicationSlug: String(d.applicationSlug ?? ""),
    status: Number(d.status ?? 0),
    isReady: Boolean(d.isReady),
    failureReason: d.failureReason ? String(d.failureReason) : null,
    requestedAtUtc: String(d.requestedAtUtc ?? ""),
    completedAtUtc: d.completedAtUtc ? String(d.completedAtUtc) : null,
    notificationEmail: d.notificationEmail ? String(d.notificationEmail) : null,
    notificationSent: Boolean(d.notificationSent),
  }
}

/**
 * Bind to `isReady`, never to `status === 3`: it is one boolean the backend owns,
 * so if the status model ever gains a state this conditional stays correct.
 */
export function provisioningState(p: Provisioning | null | undefined): ProvisioningState {
  if (!p) return "PROVISIONING"
  if (p.isReady) return "READY"
  if (p.status === ProvisioningStatus.Failed) return "FAILED"
  return "PROVISIONING"
}

export type ProvisioningLookup =
  | { found: true; data: Provisioning }
  /**
   * No request row for this subscription. NOT an error to surface: it means
   * either "this subscription predates provisioning" or "the outbox row hasn't
   * committed yet in the instant after payment". What it means for the UI depends
   * on the caller — see `MISSING_MEANS` below.
   */
  | { found: false; data: null }

/**
 * Provisioning status for one subscription. `state: false` from the service is a
 * legitimate "no row", returned here as `found: false` rather than an error.
 */
export async function fetchProvisioning(subscriptionId: string): Promise<ProvisioningLookup> {
  try {
    const res = await fetch(`${SUB()}api/provisioning/subscription/${subscriptionId}`, {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !json.data) return { found: false, data: null }
    return { found: true, data: toProvisioning(json.data) }
  } catch {
    return { found: false, data: null }
  }
}

/**
 * How a *missing* provisioning row should read, which differs by screen:
 *
 * - Just after a purchase we know a row is coming (the outbox commits with the
 *   subscription), so absent = still provisioning, and we keep polling.
 * - On My Apps, an organization subscribed before provisioning existed has no row
 *   and never will. Treating that as "setting up" would wall working applications
 *   for every pre-existing customer, so absent = ready there.
 */
export const MISSING_MEANS = {
  provisioning: "PROVISIONING" as ProvisioningState,
  ready: "READY" as ProvisioningState,
}

/* ── The "email me when it's ready" promise ────────────────────────────────── */

/**
 * Registers where to email the customer when their application becomes usable.
 *
 * The waiting UI only promises an email once this has succeeded — the platform
 * must never claim to send a message it does not send. Returns null on success,
 * an error message otherwise.
 */
export async function requestProvisioningEmail(
  subscriptionId: string,
  email: string,
): Promise<string | null> {
  try {
    const res = await fetch(`${SUB()}api/provisioning/subscription/${subscriptionId}/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return json?.message ?? "We couldn't set up the notification."
    return null
  } catch {
    return "We couldn't reach the server."
  }
}

/* ── Polling ───────────────────────────────────────────────────────────────── */

/** Poll cadence and hard stop for the post-purchase wait (guide §4.1). */
const POLL_MS = 4_000
const HARD_STOP_MS = 3 * 60_000

export interface ProvisioningPoll {
  info: Provisioning | null
  state: ProvisioningState
  /** True once we gave up watching. NOT a failure — the request is still queued. */
  timedOut: boolean
  /** True until the first response lands. */
  loading: boolean
}

/**
 * Watches one subscription until its application is usable.
 *
 * Stops after ~3 minutes and says so, rather than spinning forever or claiming a
 * failure that hasn't happened: at that point the request is still queued and will
 * very likely complete, so the honest move is to hand the wait over to the email.
 * Pauses while the tab is hidden.
 */
export function useProvisioningPoll(subscriptionId: string | null): ProvisioningPoll {
  const [info, setInfo] = useState<Provisioning | null>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [loading, setLoading] = useState(true)
  const startRef = useRef(0)

  useEffect(() => {
    if (!subscriptionId) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    startRef.current = Date.now()
    setInfo(null)
    setTimedOut(false)
    setLoading(true)

    const tick = async () => {
      if (cancelled) return
      if (typeof document !== "undefined" && document.hidden) {
        timer = setTimeout(tick, POLL_MS)
        return
      }
      const found = await fetchProvisioning(subscriptionId)
      if (cancelled) return
      setLoading(false)
      if (found.found) setInfo(found.data)

      const state = found.found ? provisioningState(found.data) : MISSING_MEANS.provisioning
      if (state !== "PROVISIONING") return // settled — Ready or Failed

      if (Date.now() - startRef.current > HARD_STOP_MS) {
        setTimedOut(true)
        return
      }
      timer = setTimeout(tick, POLL_MS)
    }

    void tick()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [subscriptionId])

  return { info, state: provisioningState(info), timedOut, loading }
}

/* ── My Apps: one lookup for every card ────────────────────────────────────── */

/** Provisioning for every live subscription of an org, keyed by application id. */
export type ProvisioningMap = Record<string, Provisioning>

/**
 * Resolves provisioning for all of an organization's live subscriptions in ONE
 * browser request.
 *
 * There is no bulk customer-facing endpoint, so the fan-out happens in the BFF
 * rather than in the browser — a list view firing a request per card is how a
 * grid of eight apps becomes eight round-trips on every render.
 */
export async function fetchOrgProvisioning(organizationId: string): Promise<ProvisioningMap> {
  try {
    const res = await fetch(apiPath(`provisioning/org/${organizationId}`), {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return {}
    const map: ProvisioningMap = {}
    for (const row of json.data as Record<string, unknown>[]) {
      const item = toProvisioning(row)
      if (item.applicationId) map[item.applicationId] = item
    }
    return map
  } catch {
    return {}
  }
}

/** Slower cadence for a list view — nobody is staring at a grid for a state change. */
const LIST_POLL_MS = 15_000

/**
 * The org's provisioning map, refreshed while anything is still being set up and
 * left alone once everything is settled. Returns `refresh` for a manual retry.
 *
 * `loading` matters as much as `map`: an empty map reads as "everything is ready"
 * (see `MISSING_MEANS`), so a caller that renders launch affordances before the
 * first response lands offers to open applications that may not exist. It is
 * DERIVED from which organization the map actually belongs to — an effect that
 * raises a stored flag can only do so one commit after the id arrives, and that
 * gap (the id typically lands a render or two after mount) is precisely the frame
 * a launch button must not appear in.
 */
export function useOrgProvisioning(organizationId: string | null | undefined) {
  const [map, setMap] = useState<ProvisioningMap>({})
  /** Whose map `map` holds — null until a response lands. */
  const [loadedFor, setLoadedFor] = useState<string | null>(null)

  const loading = organizationId ? loadedFor !== organizationId : false

  const load = useCallback(async () => {
    if (!organizationId) return {}
    const next = await fetchOrgProvisioning(organizationId)
    setMap(next)
    setLoadedFor(organizationId)
    return next
  }, [organizationId])

  useEffect(() => {
    if (!organizationId) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    // The FIRST read always happens, hidden tab or not — callers hold their UI
    // back until it lands, so deferring it would leave a background tab showing
    // a skeleton for a poll interval after the reader switches to it. Only the
    // repeat polls are worth pausing.
    const tick = async (first = false) => {
      if (cancelled) return
      if (!first && typeof document !== "undefined" && document.hidden) {
        timer = setTimeout(tick, LIST_POLL_MS)
        return
      }
      const next = await load()
      if (cancelled) return
      // Only keep watching while something is actually in flight.
      const waiting = Object.values(next).some((p) => provisioningState(p) === "PROVISIONING")
      if (waiting) timer = setTimeout(tick, LIST_POLL_MS)
    }

    void tick(true)
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [organizationId, load])

  return { map, loading, refresh: load }
}

/**
 * The state to render for one card. Applications with no provisioning row read as
 * ready — see `MISSING_MEANS`.
 */
export function cardProvisioningState(
  map: ProvisioningMap,
  applicationId: string,
): ProvisioningState {
  const entry = map[applicationId]
  return entry ? provisioningState(entry) : MISSING_MEANS.ready
}

/* ── Platform admin ────────────────────────────────────────────────────────── */

/**
 * Every request that needs an operator: failed outright, or gone quiet past
 * `stuckMinutes`. The second category is the one that matters — a missing queue
 * binding means the exchange discards the message silently, with no error
 * anywhere, and nothing else in the platform reports it.
 */
export async function fetchProvisioningAttention(stuckMinutes = 30): Promise<Provisioning[] | null> {
  try {
    const res = await fetch(`${SUB()}api/provisioning/attention?stuckMinutes=${stuckMinutes}`, {
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state || !Array.isArray(json.data)) return null
    return (json.data as Record<string, unknown>[]).map(toProvisioning)
  } catch {
    return null
  }
}

/**
 * Queues a request for another attempt. Safe to press twice — the consumer is
 * idempotent per (organization, application) — and NOT instant: the row returns to
 * Pending and the dispatch job picks it up within about a minute.
 */
export async function redriveProvisioning(
  provisioningId: string,
): Promise<{ message?: string; error?: string }> {
  try {
    const res = await fetch(`${SUB()}api/provisioning/${provisioningId}/redrive`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    })
    const json = await res.json().catch(() => null)
    if (!json?.state) return { error: json?.message ?? "We couldn't re-drive that request." }
    return { message: json?.message ?? "Queued for another attempt." }
  } catch {
    return { error: "We couldn't reach the server. Please try again." }
  }
}

/** "3 min", "2 h 14 min" — the admin table's age column. */
export function provisioningAge(requestedAtUtc: string): string {
  const started = Date.parse(requestedAtUtc)
  if (!Number.isFinite(started)) return "—"
  const minutes = Math.max(0, Math.floor((Date.now() - started) / 60_000))
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ${minutes % 60} min`
  return `${Math.floor(hours / 24)} d ${hours % 24} h`
}

/** Raw status name, for the admin table only. */
export const PROVISIONING_STATUS_NAME: Record<number, string> = {
  0: "Pending",
  1: "Dispatched",
  2: "In progress",
  3: "Ready",
  4: "Failed",
}
