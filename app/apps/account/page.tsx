"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  Building2,
  Camera,
  FileDown,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react"
import { storage } from "@sibaui/core"

import { PageCarpet } from "@/components/page-carpet"
import { SectionHeader } from "@/components/section-header"
import { ProfilePicture } from "@/components/profile-picture"
import { SecuritySettings } from "@/components/security-settings"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useNotifications } from "@/config/hooks/notification.hooks"
import { requestAccountDeletion, updateMyProfile } from "@/lib/account"
import { getCurrentUser, setCurrentUser, type CurrentUser } from "@/lib/current-user"
import { companyOrganizations, fetchMyOrganizations } from "@/lib/organizations"
import { signOut } from "@/lib/session"
import type { UserOrganization } from "@/types/organization"
import { AUTH as AUTH_PROXY } from "@/services/service"

const AUTH = () => AUTH_PROXY

interface Profile {
  firstName: string
  lastName: string
  email: string
  userName: string
  phoneNumber: string
  gender: string
  avatarUrl: string | null
}

/**
 * My account — settings-page layout (GitHub-style): flat sections separated by
 * hairline-headed groups, form fields in the left column, and the profile
 * picture in its own demarcated column on the right. No floating cards.
 */
export default function AccountPage() {
  const notifications = useNotifications()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [org, setOrg] = useState<UserOrganization | null>(null)
  const [uploading, setUploading] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [form, setForm] = useState({ firstName: "", lastName: "", phoneNumber: "", gender: "" })
  const fileRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const u: CurrentUser = getCurrentUser() ?? {}
    setProfile({
      firstName: u.firstName ?? "",
      lastName: u.lastName ?? "",
      email: u.email ?? "",
      userName: u.userName ?? "",
      phoneNumber: u.phoneNumber ?? "",
      gender: u.gender ?? "",
      avatarUrl: u.avatarUrl ?? null,
    })
    setForm({
      firstName: u.firstName ?? "",
      lastName: u.lastName ?? "",
      phoneNumber: u.phoneNumber ?? "",
      gender: u.gender ?? "",
    })
    setOrg(storage.getJsonSession("ouid") as UserOrganization | null)
  }, [])

  const fullName = `${profile?.firstName ?? ""} ${profile?.lastName ?? ""}`.trim()

  /** Save the editable fields; the backend returns the fresh user record. */
  const saveProfile = async () => {
    setSavingProfile(true)
    const r = await updateMyProfile({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender || undefined,
      phoneNumber: form.phoneNumber || undefined,
    })
    setSavingProfile(false)
    if (r.error || !r.data) {
      notifications.error(r.error ?? "We couldn't save your profile.")
      return
    }
    setCurrentUser(r.data)
    setProfile((p) =>
      p
        ? {
            ...p,
            firstName: r.data.firstName ?? "",
            lastName: r.data.lastName ?? "",
            phoneNumber: r.data.phoneNumber ?? "",
            gender: r.data.gender ?? "",
          }
        : p,
    )
    notifications.success("Profile updated.")
  }

  /** Upload the picked image; the backend stores it as a data URL on the user. */
  const onPickFile = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const form = new FormData()
      form.append("file", file)
      const res = await fetch(`${AUTH()}Account/avatar`, { method: "POST", body: form })
      const json = await res.json().catch(() => null)
      if (!json?.state || !json?.data) {
        notifications.error(json?.message ?? "We couldn't upload the image.")
        return
      }
      // Keep the client-side user record in step so every mounted component
      // (app bar, sidebar footer) picks the new picture up immediately.
      setCurrentUser(json.data)
      setProfile((p) => (p ? { ...p, avatarUrl: json.data.avatarUrl ?? null } : p))
      notifications.success("Profile picture updated.")
    } catch {
      notifications.error("We couldn't reach the server. Please try again.")
    } finally {
      setUploading(false)
    }
  }

  return (
    <PageCarpet variant="account">
      <SectionHeader title="My account" subtitle="Your profile, organization and security" />

      <div className="max-w-4xl space-y-12">
        {/* ── Profile ─────────────────────────────────────────────────────── */}
        <section>
          <h2 className="font-display text-ink border-outline/50 border-b pb-2 text-lg font-semibold">
            Profile
          </h2>

          <div className="mt-6 grid gap-10 md:grid-cols-[minmax(0,1fr)_240px]">
            {/* Fields — stacked, label above input, settings-page style.
                Name/phone/gender are yours to edit; email & username are your
                identity and stay fixed. */}
            <div className="max-w-md space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-ink mb-1.5 block text-sm font-semibold">
                    First name <span className="text-alert">*</span>
                  </Label>
                  <Input
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="border-outline bg-surface-low text-ink"
                  />
                </div>
                <div>
                  <Label className="text-ink mb-1.5 block text-sm font-semibold">
                    Last name <span className="text-alert">*</span>
                  </Label>
                  <Input
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="border-outline bg-surface-low text-ink"
                  />
                </div>
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-semibold">Email</Label>
                <Input
                  value={profile?.email || "—"}
                  readOnly
                  className="border-outline bg-surface-high/60 text-ink-muted cursor-not-allowed"
                />
                <p className="text-ink-muted mt-1 text-[11px]">
                  Your email is your sign-in identity — contact support to change it.
                </p>
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-semibold">Username</Label>
                <Input
                  value={profile?.userName || "—"}
                  readOnly
                  className="border-outline bg-surface-high/60 text-ink-muted cursor-not-allowed"
                />
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-semibold">Phone</Label>
                <Input
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  placeholder="024 000 0000"
                  className="border-outline bg-surface-low text-ink"
                />
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-semibold">Gender</Label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="border-outline bg-surface-low text-ink focus:border-primary h-9 w-full rounded-md border px-3 text-sm outline-none transition-colors duration-200"
                >
                  <option value="">Unspecified</option>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </div>
              <Button
                onClick={saveProfile}
                disabled={savingProfile || !form.firstName.trim() || !form.lastName.trim()}
                className="btn-siba-primary border-0"
              >
                {savingProfile && <Loader2 className="mr-2 size-4 animate-spin" />}
                Update profile
              </Button>
            </div>

            {/* Picture — its own labeled column, demarcated from the fields.
                Click the circle (or the Edit chip) to upload a new one. */}
            <div>
              <h3 className="text-ink mb-3 text-sm font-semibold">Profile picture</h3>
              <div className="relative w-fit">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  title="Change profile picture"
                  className="block size-[200px] overflow-hidden rounded-full"
                >
                  <ProfilePicture
                    src={profile?.avatarUrl}
                    name={fullName || profile?.userName || "You"}
                    gender={profile?.gender}
                    size={200}
                    busy={uploading}
                    pending={!profile}
                  />
                </button>
                {/* GitHub-style Edit chip overlapping the circle's lower-left. */}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="border-outline bg-surface-lowest text-ink hover:bg-surface-high absolute bottom-3 -left-1 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors duration-200"
                >
                  <Camera className="size-3.5" />
                  Edit
                </button>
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

        {/* ── Organization ────────────────────────────────────────────────── */}
        <section>
          <h2 className="font-display text-ink border-outline/50 border-b pb-2 text-lg font-semibold">
            Organization
          </h2>
          <div className="mt-5 max-w-md">
            <div className="flex items-center gap-3">
              <span className="bg-surface-high text-link grid size-10 shrink-0 place-items-center rounded-md">
                <Building2 className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-ink truncate text-sm font-medium">
                  {org?.organizationName || "No organization selected"}
                </p>
                <p className="text-ink-muted text-xs">Current workspace</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/org-select">
                  <RefreshCw className="mr-1.5 size-4" />
                  Change organisation
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/apps/register-organization">
                  <Plus className="mr-1.5 size-4" />
                  Register a new organization
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── Security (flat variant of the shared section) ───────────────── */}
        <SecuritySettings userName={profile?.userName ?? ""} flat />

        {/* ── Danger zone ─────────────────────────────────────────────────── */}
        <DangerZone />
      </div>
    </PageCarpet>
  )
}

/**
 * Account deletion — the consequences dialog. The copy adapts to what the
 * backend will actually do: organization-tied accounts get the
 * Terms-of-Service 30-day scheduled deletion; everyone else is deleted
 * immediately. Both paths point at the Help Center's data-copy flow first.
 */
function DangerZone() {
  const notifications = useNotifications()
  const [open, setOpen] = useState(false)
  const [orgTied, setOrgTied] = useState<boolean | null>(null)
  const [confirmText, setConfirmText] = useState("")
  const [busy, setBusy] = useState(false)
  const [scheduled, setScheduled] = useState<{ effectiveAtUtc: string | null } | null>(null)

  const openDialog = async () => {
    setOpen(true)
    setConfirmText("")
    setScheduled(null)
    if (orgTied === null) {
      const orgs = (await fetchMyOrganizations()) ?? []
      setOrgTied(companyOrganizations(orgs).length > 0)
    }
  }

  const confirm = async () => {
    setBusy(true)
    const r = await requestAccountDeletion()
    setBusy(false)
    if (r.error || !r.data) {
      notifications.error(r.error ?? "We couldn't process the deletion request.")
      return
    }
    if (r.data.scheduled) {
      // 30-day window — the account stays usable until the effective date.
      setScheduled({ effectiveAtUtc: r.data.effectiveAtUtc })
      return
    }
    // Immediate deletion — every session is gone; leave cleanly.
    void signOut("/login")
  }

  const effective = scheduled?.effectiveAtUtc
    ? new Date(scheduled.effectiveAtUtc).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null

  return (
    <section className="border-alert/40 rounded-xl border p-6">
      <h2 className="text-alert mb-1 flex items-center gap-2 text-sm font-semibold">
        <AlertTriangle className="size-4" />
        Danger zone
      </h2>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-ink text-sm font-medium">Delete this account</p>
          <p className="text-ink-muted text-xs leading-relaxed">
            Your sign-in, profile and personal workspace are removed. Want your data first?{" "}
            <Link href="/apps/help-center/data-copy" className="text-link hover:underline">
              Request a copy
            </Link>{" "}
            before you delete.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={openDialog}
          className="border-alert/50 text-alert hover:bg-alert/10 hover:text-alert"
        >
          <Trash2 className="mr-1.5 size-4" />
          Delete account
        </Button>
      </div>

      {open && (
        <div
          className="bg-ink/40 animate-fade-in fixed inset-0 z-50 grid place-items-center p-4 backdrop-blur-sm"
          onClick={() => !busy && setOpen(false)}
        >
          <div
            className="bg-surface-lowest border-alert/40 animate-pop w-full max-w-md rounded-2xl border p-5"
            onClick={(e) => e.stopPropagation()}
          >
            {scheduled ? (
              /* ── Scheduled (ToS 30-day window) confirmation ── */
              <>
                <h3 className="text-ink text-base font-semibold">Deletion scheduled</h3>
                <p className="text-ink-muted mt-2 text-sm leading-relaxed">
                  Because your account is attached to an organization, the Terms of Service give a{" "}
                  <span className="text-ink font-semibold">30-day window</span> before deletion
                  {effective && (
                    <>
                      {" "}
                      — your account will be deleted on{" "}
                      <span className="text-ink font-semibold">{effective}</span>
                    </>
                  )}
                  . Until then you can keep signing in, hand over your organization
                  responsibilities, and{" "}
                  <Link href="/apps/help-center/data-copy" className="text-link hover:underline">
                    request a copy of your data
                  </Link>
                  .
                </p>
                <div className="mt-4 flex justify-end">
                  <Button onClick={() => setOpen(false)} variant="outline">
                    Understood
                  </Button>
                </div>
              </>
            ) : (
              /* ── Consequences + confirmation ── */
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-ink text-base font-semibold">Delete your account?</h3>
                  <button
                    onClick={() => !busy && setOpen(false)}
                    aria-label="Close"
                    className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-8 place-items-center rounded-md transition-colors duration-200"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <ul className="text-ink-muted mt-3 space-y-1.5 text-sm leading-relaxed">
                  <li>· You are signed out everywhere and can no longer sign in.</li>
                  <li>· Your profile and personal workspace are removed.</li>
                  <li>· Subscriptions tied to your personal workspace stop being usable.</li>
                  {orgTied === null ? (
                    <li className="flex items-center gap-1.5">
                      <Loader2 className="size-3 animate-spin" /> Checking your organizations…
                    </li>
                  ) : orgTied ? (
                    <li className="text-ink">
                      · Your account is attached to an organization, so per the{" "}
                      <Link href="/apps/terms-of-service" className="text-link hover:underline">
                        Terms of Service
                      </Link>{" "}
                      deletion is scheduled with a <strong>30-day window</strong> — giving you and
                      the organization time to hand things over before we delete.
                    </li>
                  ) : (
                    <li className="text-ink">· Deletion is immediate and cannot be undone.</li>
                  )}
                </ul>

                <div className="bg-surface-high/60 mt-4 flex items-start gap-2 rounded-lg p-3 text-xs leading-relaxed">
                  <FileDown className="text-link mt-0.5 size-4 shrink-0" />
                  <span className="text-ink-muted">
                    Want your data first?{" "}
                    <Link href="/apps/help-center/data-copy" className="text-link font-medium hover:underline">
                      Follow the data-copy flow in the Help Center
                    </Link>{" "}
                    before confirming — afterwards may be too late.
                  </span>
                </div>

                <p className="text-ink mt-4 mb-1.5 text-sm font-medium">
                  Type <span className="font-semibold">DELETE</span> to confirm
                </p>
                <Input
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="border-outline bg-surface-low"
                />

                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
                    Keep my account
                  </Button>
                  <Button
                    onClick={confirm}
                    disabled={busy || confirmText.trim() !== "DELETE" || orgTied === null}
                    className="bg-alert border-0 text-white hover:brightness-110"
                  >
                    {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {orgTied ? "Schedule deletion" : "Delete my account"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

