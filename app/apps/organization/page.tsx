"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  Building2,
  Camera,
  Check,
  ChevronDown,
  Loader2,
  Lock,
  Mail,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react"
import { storage } from "@sibaui/core"

import { PageCarpet } from "@/components/page-carpet"
import { SectionHeader } from "@/components/section-header"
import { SubscriptionRow } from "@/components/subscription-manager"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { useNotifications } from "@/config/hooks/notification.hooks"
import { fetchAllPlans, type Plan } from "@/lib/plans"
import { fetchOrgSubscriptions, type OrgSubscription } from "@/lib/subscriptions"
import { signOut } from "@/lib/session"
import {
  deleteOrganization,
  fetchInvitationDelivery,
  fetchInvitations,
  fetchOrgOverview,
  removeMember,
  resendInvitation,
  revokeInvitation,
  setMemberRole,
  updateOrgProfile,
  uploadOrgLogo,
  type InvitationDelivery,
  type OrgInvitation,
  type OrgOverview,
  type OrgRoleName,
} from "@/lib/org-management"
import type { UserOrganization } from "@/types/organization"

/**
 * Organization management — the owner's control room, laid out GitHub-style:
 * identity header up top (avatar uploads on click, like GitHub), editable
 * profile, subscriptions, people & roles, invitations, and the danger zone at
 * the very bottom. The page is owner/admin-gated: the backend refuses everyone
 * else, and we show members a friendly lock screen.
 */

const ROLE_BADGE: Record<OrgRoleName, string> = {
  Owner: "bg-gold/15 text-gold-deep",
  Admin: "bg-link/10 text-link",
  User: "bg-surface-high text-ink-muted",
}

const fmtDate = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
}

export default function OrganizationPage() {
  const notifications = useNotifications()
  const [orgId, setOrgId] = useState<string | null>(null)
  const [overview, setOverview] = useState<OrgOverview | null>(null)
  const [accessError, setAccessError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [subs, setSubs] = useState<OrgSubscription[]>([])
  const [planMap, setPlanMap] = useState<Map<string, Plan>>(new Map())
  const [invites, setInvites] = useState<OrgInvitation[]>([])

  const reload = useCallback(async (id: string) => {
    const [ov, subscriptions, plans, inv] = await Promise.all([
      fetchOrgOverview(id),
      fetchOrgSubscriptions(id),
      fetchAllPlans(),
      fetchInvitations(id),
    ])
    if (ov.error || !ov.data) {
      setAccessError(ov.error ?? "We couldn't load the organization.")
    } else {
      setAccessError(null)
      setOverview(ov.data)
    }
    setSubs(subscriptions)
    setPlanMap(new Map(plans.map((p) => [p.id, p])))
    setInvites(inv.data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    const org = storage.getJsonSession("ouid") as UserOrganization | null
    if (!org?.organizationId) {
      setAccessError("Select an organization first.")
      setLoading(false)
      return
    }
    setOrgId(org.organizationId)
    void reload(org.organizationId)
  }, [reload])

  if (loading) {
    return (
      <PageCarpet variant="organization">
        <SectionHeader title="Organization" subtitle="Profile, people, roles and subscriptions" />
        {/* Mirrors the loaded layout exactly: same max width, same hairline
            section headings, same left-fields / right-circle profile grid. */}
        <div className="animate-fade-in max-w-4xl space-y-12">
          <div>
            <div className="border-outline/50 flex items-center justify-between border-b pb-2">
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-8 w-16 rounded-md" />
            </div>
            <div className="mt-6 grid gap-10 md:grid-cols-[minmax(0,1fr)_240px]">
              <div className="min-w-0">
                <Skeleton className="h-6 w-56" />
                <Skeleton className="mt-3 h-3 w-72" />
                <div className="mt-5 max-w-md space-y-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="grid grid-cols-[130px_1fr] items-center gap-3">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-4 w-40" />
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <Skeleton className="mb-3 h-4 w-32" />
                <Skeleton className="size-48 rounded-full" />
              </div>
            </div>
          </div>

          {[0, 1].map((i) => (
            <div key={i}>
              <div className="border-outline/50 flex items-center justify-between border-b pb-2">
                <Skeleton className="h-6 w-36" />
                <Skeleton className="h-8 w-24 rounded-md" />
              </div>
              <div className="mt-5 space-y-3">
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </PageCarpet>
    )
  }

  if (accessError || !overview || !orgId) {
    return (
      <PageCarpet variant="organization">
        <SectionHeader title="Organization" subtitle="Profile, people, roles and subscriptions" />
        <div className="border-outline/60 mx-auto max-w-lg rounded-xl border p-10 text-center">
          <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid size-14 place-items-center rounded-full">
            <Lock className="size-6" />
          </div>
          <h3 className="font-display text-ink mb-2 text-lg font-medium">Owners only</h3>
          <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
            {accessError ??
              "This page is for organization owners and admins. Ask an owner if you need something changed."}
          </p>
          <Button asChild variant="outline">
            <Link href="/apps">Back to My Apps</Link>
          </Button>
        </div>
      </PageCarpet>
    )
  }

  return (
    <PageCarpet variant="organization">
      <SectionHeader
        title="Organization"
        subtitle="Profile, people, roles and subscriptions — the owner's control room"
      />

      <div className="max-w-4xl space-y-12">
        <IdentityHeader
          overview={overview}
          orgId={orgId}
          onChanged={() => void reload(orgId)}
          notifyError={(m) => notifications.error(m)}
          notifySuccess={(m) => notifications.success(m)}
        />

        <SubscriptionsSection
          subs={subs}
          planMap={planMap}
          onChanged={() => void reload(orgId)}
        />

        <PeopleSection
          overview={overview}
          orgId={orgId}
          invites={invites}
          onChanged={() => void reload(orgId)}
        />

        {overview.myRole === "Owner" && overview.organization.type === "Company" && (
          <DangerZone orgId={orgId} orgName={overview.organization.name} />
        )}
      </div>
    </PageCarpet>
  )
}

/* ── Identity header — avatar + org info + edit-in-place profile ────────── */

function IdentityHeader({
  overview,
  orgId,
  onChanged,
  notifyError,
  notifySuccess,
}: {
  overview: OrgOverview
  orgId: string
  onChanged: () => void
  notifyError: (m: string) => void
  notifySuccess: (m: string) => void
}) {
  const org = overview.organization
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: org.name,
    description: org.description ?? "",
    email: org.email ?? "",
    phoneNumber: org.phoneNumber ?? "",
    countryName: org.countryName,
    businessTypeName: org.businessTypeName,
  })

  const canEdit = overview.myRole === "Owner" || overview.myRole === "Admin"

  const onPickFile = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    const r = await uploadOrgLogo(orgId, file)
    setUploading(false)
    if (r.error) {
      notifyError(r.error)
      return
    }
    notifySuccess("Organization image updated.")
    onChanged()
  }

  const save = async () => {
    if (!form.name.trim()) {
      notifyError("The organization needs a name.")
      return
    }
    setSaving(true)
    const r = await updateOrgProfile(orgId, {
      name: form.name.trim(),
      description: form.description || null,
      email: form.email || null,
      phoneNumber: form.phoneNumber || null,
      countryCode: org.countryCode,
      countryName: form.countryName,
      businessTypeCode: org.businessTypeCode,
      businessTypeName: form.businessTypeName,
    })
    setSaving(false)
    if (r.error) {
      notifyError(r.error)
      return
    }
    notifySuccess("Organization profile saved.")
    setEditing(false)
    onChanged()
  }

  return (
    // Flat settings section — hairline-headed, no floating card. Fields sit on
    // the left; the picture gets its own demarcated column on the right with a
    // GitHub-style Edit chip on the circle.
    <section>
      <div className="border-outline/50 flex items-center justify-between border-b pb-2">
        <h2 className="font-display text-ink text-lg font-semibold">Organization profile</h2>
        {canEdit && (
          <div className="flex gap-2">
            {!editing ? (
              <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                <Pencil className="mr-1.5 size-3.5" />
                Edit
              </Button>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={saving}>
                  <X className="mr-1 size-3.5" />
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={save}
                  disabled={saving}
                  className="btn-siba-primary border-0"
                >
                  {saving ? (
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  ) : (
                    <Check className="mr-1.5 size-3.5" />
                  )}
                  Save
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-10 md:grid-cols-[minmax(0,1fr)_240px]">
        {/* ── Left: details ─────────────────────────────────────────────── */}
        <div className="min-w-0">
          {!editing ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-ink text-xl font-semibold">{org.name}</h3>
                <span className="text-ink-muted bg-surface-high rounded-md px-1.5 py-0.5 text-[10px] font-medium">
                  {org.type === "Personal" ? "Personal workspace" : "Company"}
                </span>
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                    ROLE_BADGE[overview.myRole],
                  )}
                >
                  You are {overview.myRole === "Admin" ? "an admin" : `the ${overview.myRole.toLowerCase()}`}
                </span>
              </div>
              {org.description && (
                <p className="text-ink-muted mt-2 max-w-xl text-sm leading-relaxed">
                  {org.description}
                </p>
              )}
              {/* Every editable field is always visible — empty ones show a
                  dash so the owner can see what Edit lets them fill in. */}
              <dl className="mt-5 max-w-md space-y-3 text-sm">
                <MetaRow label="Contact email">
                  {org.email ? (
                    <span className="flex items-center gap-1.5">
                      <Mail className="text-ink-muted size-3.5" />
                      {org.email}
                    </span>
                  ) : (
                    "—"
                  )}
                </MetaRow>
                <MetaRow label="Phone">{org.phoneNumber || "—"}</MetaRow>
                <MetaRow label="Country">{org.countryName || "—"}</MetaRow>
                <MetaRow label="Business type">{org.businessTypeName || "—"}</MetaRow>
              </dl>
            </>
          ) : (
            <div className="grid max-w-xl gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label className="text-ink mb-1.5 block text-sm font-semibold">
                  Organization name <span className="text-alert">*</span>
                </Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="border-outline bg-surface-low"
                />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-ink mb-1.5 block text-sm font-semibold">Description</Label>
                <Textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="border-outline bg-surface-low resize-none"
                />
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-semibold">Contact email</Label>
                <Input
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="border-outline bg-surface-low"
                />
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-semibold">Phone</Label>
                <Input
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  className="border-outline bg-surface-low"
                />
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-semibold">Country</Label>
                <Input
                  value={form.countryName}
                  onChange={(e) => setForm({ ...form, countryName: e.target.value })}
                  className="border-outline bg-surface-low"
                />
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-semibold">Business type</Label>
                <Input
                  value={form.businessTypeName}
                  onChange={(e) => setForm({ ...form, businessTypeName: e.target.value })}
                  className="border-outline bg-surface-low"
                />
              </div>
            </div>
          )}
        </div>

        {/* ── Right: the picture, demarcated with its own label ─────────── */}
        <div>
          <h3 className="text-ink mb-3 text-sm font-semibold">Organization picture</h3>
          <div className="relative w-fit">
            <button
              type="button"
              onClick={() => canEdit && fileRef.current?.click()}
              disabled={!canEdit || uploading}
              title={canEdit ? "Change organization picture" : undefined}
              className="block size-48 overflow-hidden rounded-full disabled:cursor-default"
            >
              {org.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={org.logoUrl} alt="" className="size-full rounded-full object-cover" />
              ) : (
                <span className="gradient-primary grid size-full place-items-center rounded-full">
                  <Building2 className="size-16 text-white" />
                </span>
              )}
              {uploading && (
                <span className="bg-ink/55 absolute inset-0 grid place-items-center rounded-full">
                  <Loader2 className="size-7 animate-spin text-white" />
                </span>
              )}
            </button>
            {/* GitHub-style Edit chip overlapping the circle's lower-left. */}
            {canEdit && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="border-outline bg-surface-lowest text-ink hover:bg-surface-high absolute bottom-3 -left-1 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors duration-200"
              >
                <Camera className="size-3.5" />
                Edit
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              void onPickFile(e.target.files?.[0])
              e.target.value = ""
            }}
          />
        </div>
      </div>
    </section>
  )
}

/** A quiet label/value row for the profile's read view. */
function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] items-baseline gap-3">
      <dt className="text-ink-muted text-xs font-medium">{label}</dt>
      <dd className="text-ink min-w-0 truncate">{children}</dd>
    </div>
  )
}

/* ── Subscriptions ──────────────────────────────────────────────────────── */

function SubscriptionsSection({
  subs,
  planMap,
  onChanged,
}: {
  subs: OrgSubscription[]
  planMap: Map<string, Plan>
  onChanged: () => void
}) {
  return (
    <section>
      <div className="border-outline/50 mb-5 flex items-center justify-between border-b pb-2">
        <h2 className="font-display text-ink flex items-center gap-2 text-lg font-semibold">
          <ShieldCheck className="text-link size-4" />
          Subscriptions
        </h2>
        <Button asChild size="sm" variant="outline">
          <Link href="/apps/subscriptions">Manage all</Link>
        </Button>
      </div>
      {subs.length === 0 ? (
        <p className="text-ink-muted text-sm">
          No subscriptions yet —{" "}
          <Link href="/apps/store" className="text-link font-medium hover:underline">
            browse the App Store
          </Link>
          .
        </p>
      ) : (
        <div className="space-y-3">
          {subs.map((sub) => (
            <SubscriptionRow
              key={sub.id}
              sub={sub}
              plan={planMap.get(sub.subscriptionPlanId) ?? null}
              compact
              onChanged={onChanged}
            />
          ))}
        </div>
      )}
    </section>
  )
}

/* ── One open invitation — status, delivery details, resend, revoke ─────── */

const INVITE_STATUS_UI: Record<string, { label: string; cls: string }> = {
  PendingDelivery: { label: "Sending", cls: "bg-warning/10 text-warning" },
  PendingAcceptance: { label: "Awaiting acceptance", cls: "bg-link/10 text-link" },
  Accepted: { label: "Accepted", cls: "bg-success/10 text-success" },
  Expired: { label: "Expired", cls: "bg-surface-high text-ink-muted" },
  Revoked: { label: "Revoked", cls: "bg-surface-high text-ink-muted" },
  Superseded: { label: "Replaced", cls: "bg-surface-high text-ink-muted" },
  Failed: { label: "Delivery failed", cls: "bg-alert/10 text-alert" },
}

function InvitationRow({
  invite,
  orgId,
  onChanged,
}: {
  invite: OrgInvitation
  orgId: string
  onChanged: () => void
}) {
  const notifications = useNotifications()
  const [busy, setBusy] = useState<"resend" | "revoke" | null>(null)
  const [confirmRevoke, setConfirmRevoke] = useState(false)
  const [showDelivery, setShowDelivery] = useState(false)
  const [delivery, setDelivery] = useState<InvitationDelivery | null>(null)

  // Delivery polling — only while the panel is open and the state can still
  // change; stops on terminal states and cleans up on unmount.
  useEffect(() => {
    if (!showDelivery) return
    let cancelled = false
    const load = async () => {
      const r = await fetchInvitationDelivery(orgId, invite.id)
      if (!cancelled && r.data) setDelivery(r.data)
      return r.data?.status
    }
    void load()
    const timer = setInterval(async () => {
      const status = await load()
      if (status === "Delivered" || status === "DeadLettered") clearInterval(timer)
    }, 8000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [showDelivery, orgId, invite.id])

  const resend = async () => {
    setBusy("resend")
    const r = await resendInvitation(orgId, invite.id)
    setBusy(null)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    notifications.success("A fresh invitation email is on its way.")
    onChanged()
  }

  const revoke = async () => {
    setBusy("revoke")
    const r = await revokeInvitation(orgId, invite.id)
    setBusy(null)
    setConfirmRevoke(false)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    notifications.success("Invitation revoked.")
    onChanged()
  }

  const status = INVITE_STATUS_UI[invite.status] ?? INVITE_STATUS_UI.Failed
  const canResend = invite.status === "PendingDelivery" || invite.status === "PendingAcceptance"
  const canRevoke = canResend

  return (
    <div className="border-outline/60 rounded-lg border border-dashed p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-ink flex items-center gap-2 truncate text-sm">
            {/* The backend masks recipient emails on purpose. */}
            {invite.email}
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", status.cls)}>
              {status.label}
            </span>
          </p>
          <p className="text-ink-muted text-xs">
            {invite.role} · expires {fmtDate(invite.expiresAtUtc)}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowDelivery((v) => !v)}
            className="text-ink-muted hover:text-ink h-8 px-2 text-xs"
          >
            <Mail className="mr-1 size-3.5" />
            Delivery
            <ChevronDown
              className={cn("ml-0.5 size-3 transition-transform duration-200", showDelivery && "rotate-180")}
            />
          </Button>
          {canResend && (
            <Button
              size="sm"
              variant="outline"
              onClick={resend}
              disabled={busy !== null}
              className="h-8 text-xs"
            >
              {busy === "resend" ? (
                <Loader2 className="mr-1 size-3.5 animate-spin" />
              ) : (
                <RefreshCw className="mr-1 size-3.5" />
              )}
              Resend
            </Button>
          )}
          {canRevoke && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmRevoke(true)}
              disabled={busy !== null}
              className="text-alert hover:bg-alert/10 hover:text-alert h-8 px-2"
              title="Revoke invitation"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {showDelivery && (
        <div className="bg-surface-low mt-2 rounded-md p-2.5 text-xs">
          {delivery === null ? (
            <span className="text-ink-muted flex items-center gap-1.5">
              <Loader2 className="size-3 animate-spin" />
              Checking delivery…
            </span>
          ) : (
            <div className="text-ink-muted flex flex-wrap gap-x-4 gap-y-1">
              <span>
                Email:{" "}
                <span
                  className={cn(
                    "font-medium",
                    delivery.status === "Delivered"
                      ? "text-success"
                      : delivery.status === "Failed" || delivery.status === "DeadLettered"
                        ? "text-alert"
                        : "text-ink",
                  )}
                >
                  {delivery.status === "DeadLettered" ? "Given up" : delivery.status}
                </span>
              </span>
              <span>Attempts: {delivery.attemptCount}</span>
              {delivery.dispatchedAtUtc && <span>Sent {fmtDate(delivery.dispatchedAtUtc)}</span>}
              {delivery.lastErrorCode && (
                <span className="text-alert">Last error: {delivery.lastErrorCode}</span>
              )}
            </div>
          )}
        </div>
      )}

      {confirmRevoke && (
        <div
          className="bg-ink/40 animate-fade-in fixed inset-0 z-50 grid place-items-center p-4 backdrop-blur-sm"
          onClick={() => setConfirmRevoke(false)}
        >
          <div
            className="bg-surface-lowest border-outline/60 animate-pop w-full max-w-sm rounded-2xl border p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-ink text-base font-semibold">Revoke this invitation?</h4>
            <p className="text-ink-muted mt-2 text-sm leading-relaxed">
              The emailed link stops working immediately and {invite.email} won&apos;t be able to
              join. You can always invite them again.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirmRevoke(false)} disabled={busy !== null}>
                Keep invitation
              </Button>
              <Button
                onClick={revoke}
                disabled={busy !== null}
                className="bg-alert border-0 text-white hover:brightness-110"
              >
                {busy === "revoke" && <Loader2 className="mr-2 size-4 animate-spin" />}
                Revoke
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── People & roles + invitations ───────────────────────────────────────── */

function PeopleSection({
  overview,
  orgId,
  invites,
  onChanged,
}: {
  overview: OrgOverview
  orgId: string
  invites: OrgInvitation[]
  onChanged: () => void
}) {
  const notifications = useNotifications()
  const isOwner = overview.myRole === "Owner"
  const [busyUser, setBusyUser] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<{ userId: string; name: string } | null>(null)

  const changeRole = async (userId: string, role: OrgRoleName) => {
    setBusyUser(userId)
    const r = await setMemberRole(orgId, userId, role)
    setBusyUser(null)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    notifications.success(r.message ?? "Role updated.")
    onChanged()
  }

  const remove = async () => {
    if (!confirmRemove) return
    setBusyUser(confirmRemove.userId)
    const r = await removeMember(orgId, confirmRemove.userId)
    setBusyUser(null)
    setConfirmRemove(null)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    notifications.success(r.message ?? "Member removed.")
    onChanged()
  }

  // Everything except terminal-and-quiet states is worth showing; Superseded
  // rows are hidden because their replacement is in the list already.
  const visibleInvites = invites.filter(
    (i) => i.status !== "Superseded" && i.status !== "Revoked" && i.status !== "Accepted",
  )

  return (
    <section>
      <div className="border-outline/50 mb-5 flex items-center justify-between border-b pb-2">
        <h2 className="font-display text-ink flex items-center gap-2 text-lg font-semibold">
          <Users className="text-link size-4" />
          People
          <span className="text-ink-muted bg-surface-high rounded-full px-2 py-0.5 text-[10px] font-medium">
            {overview.members.length}
          </span>
        </h2>
        <Button asChild size="sm" className="btn-siba-primary border-0">
          <Link href="/apps/members">
            <UserPlus className="mr-1.5 size-3.5" />
            Invite members
          </Link>
        </Button>
      </div>

      <div className="space-y-2">
        {overview.members.map((m) => (
          <div
            key={m.userId}
            className="border-outline/60 bg-surface-lowest flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
          >
            <div className="min-w-0">
              <p className="text-ink truncate text-sm font-medium">{m.fullName || m.userName}</p>
              <p className="text-ink-muted truncate text-xs">
                {m.email} · joined {fmtDate(m.joinedDate)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isOwner ? (
                <select
                  value={m.role}
                  disabled={busyUser === m.userId}
                  onChange={(e) => void changeRole(m.userId, e.target.value as OrgRoleName)}
                  className="border-outline bg-surface-low text-ink focus:border-primary h-8 rounded-md border px-2 text-xs font-medium outline-none transition-colors duration-200"
                  title="Change role — granting Owner shares (or hands off) ownership"
                >
                  <option value="Owner">Owner</option>
                  <option value="Admin">Admin</option>
                  <option value="User">User</option>
                </select>
              ) : (
                <span
                  className={cn(
                    "rounded-md px-2 py-1 text-[10px] font-semibold",
                    ROLE_BADGE[m.role],
                  )}
                >
                  {m.role}
                </span>
              )}
              {isOwner && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busyUser === m.userId}
                  onClick={() => setConfirmRemove({ userId: m.userId, name: m.fullName || m.email })}
                  className="text-alert hover:bg-alert/10 hover:text-alert h-8 px-2"
                  title="Remove from organization"
                >
                  {busyUser === m.userId ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <UserMinus className="size-3.5" />
                  )}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {isOwner && (
        <p className="text-ink-muted mt-3 text-xs leading-relaxed">
          Granting someone the <span className="text-ink font-medium">Owner</span> role shares full
          control — that&apos;s how you hand off or spread ownership. An organization always keeps
          at least one owner.
        </p>
      )}

      {/* Open invitations — email-delivered; track, resend, revoke. */}
      {visibleInvites.length > 0 && (
        <div className="border-outline/50 mt-5 border-t pt-4">
          <h4 className="text-ink mb-2 text-xs font-semibold tracking-wide uppercase">
            Open invitations
          </h4>
          <div className="space-y-2">
            {visibleInvites.map((invite) => (
              <InvitationRow key={invite.id} invite={invite} orgId={orgId} onChanged={onChanged} />
            ))}
          </div>
          <p className="text-ink-muted mt-2 text-[11px] leading-relaxed">
            Invitation links travel only in the recipient&apos;s email — if it didn&apos;t arrive,
            check the delivery status or resend (a resend issues a fresh link).
          </p>
        </div>
      )}

      {/* Remove-member confirm */}
      {confirmRemove && (
        <div
          className="bg-ink/40 animate-fade-in fixed inset-0 z-50 grid place-items-center p-4 backdrop-blur-sm"
          onClick={() => setConfirmRemove(null)}
        >
          <div
            className="bg-surface-lowest border-outline/60 animate-pop w-full max-w-sm rounded-2xl border p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-ink text-base font-semibold">Remove {confirmRemove.name}?</h4>
            <p className="text-ink-muted mt-2 text-sm leading-relaxed">
              They lose access to this organization and its applications immediately. Their
              account itself is not deleted.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirmRemove(null)}>
                Cancel
              </Button>
              <Button onClick={remove} className="bg-alert border-0 text-white hover:brightness-110">
                Remove member
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

/* ── Danger zone ────────────────────────────────────────────────────────── */

function DangerZone({ orgId, orgName }: { orgId: string; orgName: string }) {
  const notifications = useNotifications()
  const [open, setOpen] = useState(false)
  const [confirmText, setConfirmText] = useState("")
  const [busy, setBusy] = useState(false)

  const destroy = async () => {
    setBusy(true)
    const r = await deleteOrganization(orgId)
    setBusy(false)
    if (r.error) {
      notifications.error(r.error)
      return
    }
    // The org this session is scoped to no longer exists — restart cleanly.
    void signOut("/login")
  }

  return (
    <section className="border-alert/40 rounded-xl border p-6">
      <h3 className="text-alert mb-1 flex items-center gap-2 text-sm font-semibold">
        <AlertTriangle className="size-4" />
        Danger zone
      </h3>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-ink text-sm font-medium">Delete this organization</p>
          <p className="text-ink-muted text-xs leading-relaxed">
            Members lose access and subscriptions stop being usable. This cannot be undone.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setOpen(true)}
          className="border-alert/50 text-alert hover:bg-alert/10 hover:text-alert"
        >
          <Trash2 className="mr-1.5 size-4" />
          Delete organization
        </Button>
      </div>

      {open && (
        <div
          className="bg-ink/40 animate-fade-in fixed inset-0 z-50 grid place-items-center p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-surface-lowest border-alert/40 animate-pop w-full max-w-md rounded-2xl border p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-ink text-base font-semibold">
              Delete {orgName}?
            </h4>
            <p className="text-ink-muted mt-2 text-sm leading-relaxed">
              This permanently removes the organization, its memberships and access to its
              applications. Type <span className="text-ink font-semibold">{orgName}</span> to
              confirm.
            </p>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={orgName}
              className="border-outline bg-surface-low mt-3"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
                Keep organization
              </Button>
              <Button
                onClick={destroy}
                disabled={busy || confirmText.trim() !== orgName}
                className="bg-alert border-0 text-white hover:brightness-110"
              >
                {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                I understand — delete it
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
