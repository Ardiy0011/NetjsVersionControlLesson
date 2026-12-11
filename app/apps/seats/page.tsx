"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  AlertCircle,
  Check,
  Clock,
  Loader2,
  Mail,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react"
import { storage } from "@sibaui/core"

import { SectionHeader } from "@/components/section-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useNotifications } from "@/config/hooks/notification.hooks"
import { isEmail } from "@/lib/members"
import { fetchOrgOverview, createInvitation, type OrgMember, type OrgRoleName } from "@/lib/org-management"
import { fetchAllPlans, money, type Plan } from "@/lib/plans"
import { fetchOrgSubscriptions, type OrgSubscription } from "@/lib/subscriptions"
import {
  assignSeat,
  bindPendingSeats,
  fetchSeatOverview,
  fetchSeatRequests,
  revokeSeat,
  reviewSeatRequest,
  type Seat,
  type SeatOverview,
  type SeatRequest,
} from "@/lib/seats"
import type { UserOrganization } from "@/types/organization"

const PER_SEAT = 2

const fmtDate = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
}

type SubscriptionSeats = {
  subscription: OrgSubscription
  plan: Plan | null
  overview: SeatOverview
}

/**
 * Seat management — who in the organization may open each per-seat application.
 *
 * Distinct from Members, which is who belongs to the organization at all. An
 * organization can have forty members and twelve CRM seats; this page decides which
 * twelve. Owners and Admins only.
 */
export default function SeatsPage() {
  const [orgId, setOrgId] = useState<string | null>(null)
  const [myRole, setMyRole] = useState<OrgRoleName>("User")
  const [members, setMembers] = useState<OrgMember[]>([])
  const [groups, setGroups] = useState<SubscriptionSeats[] | null>(null)
  const [requests, setRequests] = useState<SeatRequest[]>([])
  const [ready, setReady] = useState(false)

  const canManage = myRole === "Owner" || myRole === "Admin"

  const load = useCallback(async (organizationId: string) => {
    const overview = await fetchOrgOverview(organizationId)
    const orgMembers = overview.data?.members ?? []

    if (overview.data) {
      setMyRole(overview.data.myRole)
      setMembers(orgMembers)
    }

    // Attach seats that were held for people who had no account when they were
    // assigned. Done here, before the seat lists are read, so a new hire who has since
    // accepted their invitation shows as active on this load rather than the next one.
    //
    // The mapping comes from the auth service's member list and is relayed by an
    // administrator — it is never taken from the person gaining the seat.
    if (orgMembers.length > 0) {
      await bindPendingSeats(
        organizationId,
        orgMembers
          .filter((m) => m.email && m.userId)
          .map((m) => ({ email: m.email, userId: m.userId })),
      )
    }

    const [subs, plans, reqs] = await Promise.all([
      fetchOrgSubscriptions(organizationId),
      fetchAllPlans(),
      fetchSeatRequests(organizationId),
    ])

    setRequests(reqs)

    const plansById = new Map(plans.map((p) => [p.id, p]))

    // Only per-seat subscriptions have seats to manage. A flat-rate one has no
    // assignment concept at all, so listing it here would invite an administrator to
    // solve a problem it does not have.
    const perSeat = subs.filter(
      (s) => plansById.get(s.subscriptionPlanId)?.pricingModel === PER_SEAT,
    )

    const loaded = await Promise.all(
      perSeat.map(async (s) => {
        const seatOverview = await fetchSeatOverview(s.id)
        return seatOverview
          ? { subscription: s, plan: plansById.get(s.subscriptionPlanId) ?? null, overview: seatOverview }
          : null
      }),
    )

    setGroups(loaded.filter((g): g is SubscriptionSeats => g !== null))
  }, [])

  useEffect(() => {
    void (async () => {
      const org = storage.getJsonSession("ouid") as UserOrganization | null
      if (!org?.organizationId) {
        setReady(true)
        return
      }
      setOrgId(org.organizationId)
      await load(org.organizationId)
      setReady(true)
    })()
  }, [load])

  const reload = useCallback(async () => {
    if (orgId) await load(orgId)
  }, [load, orgId])

  const pending = useMemo(() => requests.filter((r) => r.status === "Pending"), [requests])

  if (!ready) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (!orgId) {
    return (
      <div className="p-6">
        <p className="text-ink-muted text-sm">
          Select an organization before managing seats.
        </p>
      </div>
    )
  }

  if (!canManage) {
    return (
      <div className="p-6">
        <div className="border-outline/60 bg-surface-lowest rounded-xl border p-10 text-center">
          <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <Users className="size-6" />
          </div>
          <h3 className="font-display text-ink mb-2 text-lg font-medium">Seats are managed by your admins</h3>
          <p className="text-ink-muted mx-auto max-w-md text-sm">
            Only an Owner or Admin of your organization can assign seats. If you need access
            to an application, request it from{" "}
            <Link href="/apps" className="text-link underline">
              My Apps
            </Link>
            .
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 p-6">
      <SectionHeader
        title="Seats"
        subtitle="Decide who in your organization can open each application you pay per seat for."
      />

      {pending.length > 0 && (
        <PendingRequests requests={pending} onReviewed={reload} />
      )}

      {groups === null ? (
        <Skeleton className="h-40 w-full" />
      ) : groups.length === 0 ? (
        <div className="border-outline/70 bg-surface-lowest rounded-xl border p-10 text-center">
          <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <Users className="size-6" />
          </div>
          <h3 className="font-display text-ink mb-2 text-lg font-medium">Nothing to assign</h3>
          <p className="text-ink-muted mx-auto max-w-md text-sm">
            None of your subscriptions are priced per seat. Applications on a flat-rate plan are
            open to everyone in your organization.
          </p>
        </div>
      ) : (
        groups.map((g) => (
          <SeatPanel
            key={g.subscription.id}
            group={g}
            orgId={orgId}
            members={members}
            onChanged={reload}
          />
        ))
      )}
    </div>
  )
}

/* ── The admin's queue ──────────────────────────────────────────────────── */

function PendingRequests({
  requests,
  onReviewed,
}: {
  requests: SeatRequest[]
  onReviewed: () => Promise<void>
}) {
  const notifications = useNotifications()
  const [busy, setBusy] = useState<string | null>(null)

  const review = async (r: SeatRequest, decision: "approve" | "decline") => {
    setBusy(r.id)
    const result = await reviewSeatRequest(r.id, decision)
    setBusy(null)

    if ("error" in result) {
      // Most often "all seats are assigned" — the request stays open deliberately,
      // so the admin can free or buy a seat and approve this same one.
      notifications.error(result.error)
      return
    }

    notifications.success(
      decision === "approve"
        ? `${r.requestedByEmail} now has a seat.`
        : `Request from ${r.requestedByEmail} declined.`,
    )
    await onReviewed()
  }

  return (
    <div className="border-outline/60 bg-surface-lowest rounded-xl border">
      <div className="border-outline/50 flex items-center gap-2 border-b p-4">
        <Clock className="text-warning size-4" />
        <h3 className="text-ink text-sm font-semibold">
          {requests.length} access request{requests.length === 1 ? "" : "s"} waiting
        </h3>
      </div>

      <ul className="divide-outline/40 divide-y">
        {requests.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="text-ink text-sm font-medium">
                {r.requestedByName || r.requestedByEmail}
                <span className="text-ink-muted font-normal"> wants {r.applicationName}</span>
              </p>
              <p className="text-ink-muted mt-0.5 text-xs">
                {r.requestedByEmail} · asked {fmtDate(r.requestedAtUtc)}
              </p>
              {r.justification && (
                <p className="text-ink-muted mt-1 text-xs italic">“{r.justification}”</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={busy === r.id}
                onClick={() => review(r, "decline")}
              >
                <X className="mr-1.5 size-3.5" />
                Decline
              </Button>
              <Button size="sm" disabled={busy === r.id} onClick={() => review(r, "approve")}>
                {busy === r.id ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : (
                  <Check className="mr-1.5 size-3.5" />
                )}
                Approve
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── One subscription's seats ───────────────────────────────────────────── */

function SeatPanel({
  group,
  orgId,
  members,
  onChanged,
}: {
  group: SubscriptionSeats
  orgId: string
  members: OrgMember[]
  onChanged: () => Promise<void>
}) {
  const notifications = useNotifications()
  const { subscription, plan, overview } = group
  const [email, setEmail] = useState("")
  // "" means nothing picked yet. Only meaningful when the application declares roles;
  // when it declares none the field is not rendered and this stays empty.
  const [appRoleCode, setAppRoleCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [revoking, setRevoking] = useState<string | null>(null)

  const roles = overview.assignableRoles
  // An application that declares roles expects one to be chosen. Leaving it optional
  // is what produced the bug this field exists to fix: the administrator picks nobody,
  // the application falls back to its lowest role, and the person they meant to make a
  // manager signs in with no access to the thing they were hired to run.
  const rolesOffered = roles.length > 0
  const roleName = (code: string | null) =>
    code ? (roles.find((r) => r.code === code)?.name ?? code) : null

  const live = overview.seats.filter((s) => s.status !== "Revoked")
  const full = overview.availableCount <= 0
  const appName = plan?.applicationName || subscription.subscriptionPlanName

  const assign = async () => {
    const address = email.trim()
    if (!isEmail(address)) {
      notifications.error("Enter a valid email address.")
      return
    }

    if (rolesOffered && !appRoleCode) {
      notifications.error(`Choose what this person will be in ${appName}.`)
      return
    }

    setBusy(true)

    // Invite FIRST, seat second, and only when they aren't already a member.
    //
    // The order matters on failure: inviting then failing to seat leaves someone in
    // the organization without access, which an administrator can see and fix. Seating
    // then failing to invite would reserve a paid seat for a person who never received
    // an email and has no way in — an invisible loss of a seat they are billed for.
    const member = members.find((m) => m.email?.toLowerCase() === address.toLowerCase())

    if (!member) {
      const invited = await createInvitation(
        orgId,
        { email: address, role: "User" },
        `seat-${orgId}-${address.toLowerCase()}-${Date.now()}`,
      )
      if (invited.error) {
        setBusy(false)
        notifications.error(invited.error)
        return
      }
    }

    // The account id is passed only for an existing member, and only from the auth
    // service's own member list — so the seat binds to a real person rather than to an
    // address anyone could have typed.
    const result = await assignSeat(
      subscription.id,
      address,
      member?.fullName,
      member?.userId,
      appRoleCode || undefined,
    )
    setBusy(false)

    if ("error" in result) {
      notifications.error(
        member
          ? result.error
          : `${address} was invited to your organization, but the seat couldn't be assigned: ${result.error}`,
      )
      return
    }

    notifications.success(
      member
        ? `${address} now has a seat for ${appName}.`
        : `${address} has been invited and given a seat for ${appName}. It activates when they accept.`,
    )
    setEmail("")
    setAppRoleCode("")
    await onChanged()
  }

  const revoke = async (seat: Seat) => {
    setRevoking(seat.id)
    const err = await revokeSeat(subscription.id, seat.id)
    setRevoking(null)

    if (err) {
      notifications.error(err.error)
      return
    }

    notifications.success(`${seat.email} no longer has a seat for ${appName}.`)
    await onChanged()
  }

  return (
    <div className="border-outline/60 bg-surface-lowest rounded-xl border">
      <div className="border-outline/50 flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div>
          <h3 className="text-ink text-sm font-semibold">{appName}</h3>
          <p className="text-ink-muted mt-0.5 text-xs">
            {subscription.subscriptionPlanName}
            {plan && ` · ${money(plan.price, plan.currencyCode)} per seat`}
          </p>
        </div>

        <div className="text-right">
          <p className="text-ink text-sm font-semibold">
            {overview.assignedCount} / {overview.seatQuantity} seats used
          </p>
          <p className={cn("mt-0.5 text-xs", full ? "text-warning" : "text-ink-muted")}>
            {full ? "No seats available" : `${overview.availableCount} available`}
          </p>
        </div>
      </div>

      {overview.pendingSeatQuantity != null && (
        <p className="text-ink-muted border-outline/40 border-b px-4 py-2 text-xs">
          Dropping to {overview.pendingSeatQuantity} seats at your next renewal.
        </p>
      )}

      {/* Assign */}
      <div className="border-outline/40 border-b p-4">
        <Label htmlFor={`assign-${subscription.id}`} className="text-ink mb-1.5 block text-sm font-medium">
          Give a seat to
        </Label>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id={`assign-${subscription.id}`}
            type="email"
            value={email}
            placeholder="name@company.com"
            disabled={busy || full}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void assign()
            }}
            className="border-outline bg-surface-low max-w-sm flex-1"
          />
          {rolesOffered && (
            <select
              aria-label={`Role in ${appName}`}
              value={appRoleCode}
              disabled={busy || full}
              onChange={(e) => setAppRoleCode(e.target.value)}
              className="border-outline bg-surface-low text-ink focus:border-primary h-9 rounded-md border px-3 text-sm outline-none transition-colors duration-200"
            >
              <option value="">Role in {appName}…</option>
              {roles.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
          <Button onClick={assign} disabled={busy || full}>
            {busy ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : <UserPlus className="mr-1.5 size-4" />}
            Assign seat
          </Button>
        </div>
        <p className="text-ink-muted mt-1.5 text-xs">
          {full
            ? "Every seat is assigned. Revoke one, or buy more from Billing, before adding someone."
            : rolesOffered
              ? `They don't have to be a member yet — we'll invite them and hold the seat until they accept. Their role decides what they can do inside ${appName}, and takes effect the first time they open it.`
              : "They don't have to be a member yet — we'll invite them and hold the seat until they accept."}
        </p>
      </div>

      {/* Assigned */}
      {live.length === 0 ? (
        <p className="text-ink-muted p-4 text-sm">
          No seats assigned yet. Nobody in your organization can open {appName}.
        </p>
      ) : (
        <ul className="divide-outline/40 divide-y">
          {live.map((seat) => (
            <li key={seat.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-ink flex items-center gap-2 text-sm font-medium">
                  {seat.fullName || seat.email}
                  {seat.status === "Invited" && (
                    <span className="bg-warning/10 text-warning inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                      <Mail className="size-3" />
                      Awaiting sign-in
                    </span>
                  )}
                </p>
                <p className="text-ink-muted mt-0.5 text-xs">
                  {seat.email} · assigned {fmtDate(seat.assignedAtUtc)}
                  {roleName(seat.appRoleCode) ? ` · ${roleName(seat.appRoleCode)}` : ""}
                </p>
              </div>

              <Button
                size="sm"
                variant="ghost"
                disabled={revoking === seat.id}
                onClick={() => revoke(seat)}
                className="text-alert hover:bg-alert/10 hover:text-alert"
              >
                {revoking === seat.id ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="mr-1.5 size-3.5" />
                )}
                Revoke
              </Button>
            </li>
          ))}
        </ul>
      )}

      {full && (
        <div className="border-outline/40 text-ink-muted flex items-center gap-2 border-t p-4 text-xs">
          <AlertCircle className="size-3.5 shrink-0" />
          Need more?{" "}
          <Link href="/apps/subscriptions" className="text-link underline">
            Add seats from Subscriptions
          </Link>{" "}
          — you&apos;ll only be charged for the rest of this billing period.
        </div>
      )}
    </div>
  )
}
