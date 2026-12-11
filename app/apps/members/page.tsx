"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import {
  AlertCircle,
  Building2,
  Check,
  Loader2,
  Mail,
  MailCheck,
  Send,
  Upload,
  UserPlus,
  Users,
} from "lucide-react"
import { storage } from "@sibaui/core"

import { SectionHeader } from "@/components/section-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useNotifications } from "@/config/hooks/notification.hooks"
import { getUserAudience, type UserAudience } from "@/lib/subscriptions"
import { isEmail, parseEmailList, parseMembersCsv, type InviteInput } from "@/lib/members"
import { fetchMyOrganizations } from "@/lib/organizations"
import { createInvitation, type OrgRoleName } from "@/lib/org-management"
import type { UserOrganization } from "@/types/organization"

type Mode = "single" | "bulk" | "csv"

const CSV_TEMPLATE = "firstName,lastName,email\nAda,Lovelace,ada@acme.com\n"

type InviteOutcome = {
  email: string
  ok: boolean
  alreadyMember?: boolean
  message?: string
}

/**
 * Team member onboarding — INVITATION based, wired to the auth service's
 * invitation flow:
 *
 *   1 · An Owner/Admin records the member's email (+ optional name and role).
 *   2 · The auth service creates the invitation and EMAILS the member a secure
 *       link (there is deliberately no link to copy from here — the token only
 *       ever travels in the email).
 *   3 · The member opens the link, sets their OWN password, and signs in.
 *
 * Pending invitations (with delivery status, resend and revoke) live on the
 * Organization page.
 */
export default function MembersPage() {
  const notifications = useNotifications()
  const [orgId, setOrgId] = useState<string | null>(null)
  const [orgName, setOrgName] = useState<string>("")
  const [audience, setAudience] = useState<UserAudience>("Organization")
  const [myRole, setMyRole] = useState<OrgRoleName>("User")
  const [ready, setReady] = useState(false)

  const [mode, setMode] = useState<Mode>("single")
  const [busy, setBusy] = useState(false)
  const [results, setResults] = useState<InviteOutcome[]>([])

  // Single form
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "" })
  const [role, setRole] = useState<Exclude<OrgRoleName, "Owner">>("User")

  // Bulk
  const [bulk, setBulk] = useState("")

  // CSV
  const [csvRows, setCsvRows] = useState<InviteInput[]>([])
  const [csvName, setCsvName] = useState("")

  useEffect(() => {
    const org = storage.getJsonSession("ouid") as UserOrganization | null
    setOrgId(org?.organizationId ?? null)
    setOrgName(org?.organizationName ?? "")
    void (async () => {
      const [aud, mine] = await Promise.all([getUserAudience(), fetchMyOrganizations()])
      setAudience(aud)
      const current = (mine ?? []).find((o) => o.organizationId === org?.organizationId)
      setMyRole(current?.role ?? "User")
      setReady(true)
    })()
  }, [])

  const bulkEmails = useMemo(() => parseEmailList(bulk), [bulk])

  const invite = async (
    inputs: { email: string; firstName?: string; lastName?: string; role?: Exclude<OrgRoleName, "Owner"> }[],
  ) => {
    if (!orgId || inputs.length === 0) return
    setBusy(true)
    const outcomes: InviteOutcome[] = []
    for (const input of inputs) {
      // One idempotency key per logical invitation (a UUID, per the contract);
      // sequential on purpose so seat-limit errors read cleanly.
      const r = await createInvitation(orgId, input, crypto.randomUUID())
      if (r.error) {
        outcomes.push({ email: input.email, ok: false, message: r.error })
      } else if (r.data?.alreadyMember) {
        outcomes.push({ email: input.email, ok: true, alreadyMember: true })
      } else {
        outcomes.push({ email: input.email, ok: true })
      }
    }
    setBusy(false)
    setResults((prev) => [...outcomes, ...prev])

    const sent = outcomes.filter((o) => o.ok && !o.alreadyMember).length
    if (sent > 0) {
      notifications.success(
        sent === 1
          ? "Invitation queued — they'll receive an email with their secure link."
          : `${sent} invitations queued for email delivery.`,
      )
    }
    const failed = outcomes.filter((o) => !o.ok)
    if (failed.length === 1 && outcomes.length === 1) {
      notifications.error(failed[0].message ?? "We couldn't create the invitation.")
    }
  }

  const submitSingle = async () => {
    if (!isEmail(form.email)) {
      notifications.error("Enter a valid email address.")
      return
    }
    await invite([
      {
        email: form.email.trim(),
        firstName: form.firstName.trim() || undefined,
        lastName: form.lastName.trim() || undefined,
        role,
      },
    ])
    setForm({ firstName: "", lastName: "", email: "" })
    setRole("User")
  }

  const submitBulk = async () => {
    await invite(bulkEmails.map((email) => ({ email })))
    setBulk("")
  }

  const submitCsv = async () => {
    await invite(
      csvRows.map((r) => ({
        email: r.email,
        firstName: r.firstName || undefined,
        lastName: r.lastName || undefined,
      })),
    )
    setCsvRows([])
    setCsvName("")
  }

  const onCsvFile = async (file: File | undefined) => {
    if (!file) return
    setCsvName(file.name)
    const text = await file.text()
    setCsvRows(parseMembersCsv(text))
  }

  if (!ready) {
    return (
      <>
        <SectionHeader title="Team members" subtitle="Invite employees to your organization" />
        <div className="animate-fade-in grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="border-outline/70 bg-surface-lowest rounded-xl border p-6">
            <Skeleton className="h-9 w-72" />
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i}>
                  <Skeleton className="mb-2 h-3 w-20" />
                  <Skeleton className="h-9 w-full rounded-md" />
                </div>
              ))}
            </div>
            <Skeleton className="mt-6 h-9 w-32 rounded-md" />
          </div>
          <div className="border-outline/70 bg-surface-lowest h-fit rounded-xl border p-5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="mt-3 h-3 w-full" />
          </div>
        </div>
      </>
    )
  }

  // ── Individual workspace: members are an org feature. ──────────────────────
  if (audience === "Individual") {
    return (
      <>
        <SectionHeader title="Team members" subtitle="Invite employees to your organization" />
        <div className="border-outline/70 bg-surface-lowest rounded-xl border p-10 text-center">
          <div className="gradient-primary mx-auto mb-4 grid size-12 place-items-center rounded-full text-white">
            <Building2 className="size-6" />
          </div>
          <h3 className="font-display text-ink mb-2 text-lg font-medium">
            Register an organization first
          </h3>
          <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
            Team members belong to a company workspace. Create one to start inviting employees.
          </p>
          <Button asChild className="btn-siba-primary border-0">
            <Link href="/apps/register-organization">Register organization</Link>
          </Button>
        </div>
      </>
    )
  }

  // ── Ordinary members can't manage invitations. ─────────────────────────────
  if (myRole === "User") {
    return (
      <>
        <SectionHeader title="Team members" subtitle="Invite employees to your organization" />
        <div className="border-outline/70 bg-surface-lowest rounded-xl border p-10 text-center">
          <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid size-12 place-items-center rounded-full">
            <Users className="size-6" />
          </div>
          <h3 className="font-display text-ink mb-2 text-lg font-medium">Owners and admins only</h3>
          <p className="text-ink-muted mx-auto max-w-sm text-sm">
            Inviting members is managed by your organization&apos;s owner or admins.
          </p>
        </div>
      </>
    )
  }

  const TABS: { key: Mode; label: string; Icon: typeof UserPlus }[] = [
    { key: "single", label: "Single", Icon: UserPlus },
    { key: "bulk", label: "Bulk emails", Icon: Mail },
    { key: "csv", label: "CSV upload", Icon: Upload },
  ]

  return (
    <>
      <SectionHeader
        title="Team members"
        subtitle={`Invite employees to ${orgName || "your organization"} — each gets a secure email link and sets their own password`}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* Invite panel */}
        <div className="border-outline/70 bg-surface-lowest rounded-xl border p-6">
          {/* Mode tabs */}
          <div className="border-outline/70 bg-surface-low mb-6 inline-flex rounded-lg border p-1 text-sm">
            {TABS.map(({ key, label, Icon }) => (
              <button
                key={key}
                onClick={() => setMode(key)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors duration-200",
                  mode === key ? "bg-primary text-white" : "text-ink-muted hover:text-ink",
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>

          {mode === "single" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label className="text-ink mb-1.5 block text-sm font-medium">
                  Email <span className="text-alert">*</span>
                </Label>
                <Input
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="ada@acme.com"
                  className="border-outline bg-surface-low"
                />
                <p className="text-ink-muted mt-1 text-[11px]">
                  The invitation link is emailed here — it becomes their sign-in username.
                </p>
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-medium">First name</Label>
                <Input
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  placeholder="Ada"
                  className="border-outline bg-surface-low"
                />
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-medium">Last name</Label>
                <Input
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  placeholder="Lovelace"
                  className="border-outline bg-surface-low"
                />
              </div>
              <div>
                <Label className="text-ink mb-1.5 block text-sm font-medium">Role</Label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Exclude<OrgRoleName, "Owner">)}
                  className="border-outline bg-surface-low text-ink focus:border-primary h-9 w-full rounded-md border px-3 text-sm outline-none transition-colors duration-200"
                >
                  <option value="User">User</option>
                  {/* Only an Owner may delegate the Admin role. */}
                  {myRole === "Owner" && <option value="Admin">Admin</option>}
                </select>
              </div>
              <div className="sm:col-span-2">
                <Button onClick={submitSingle} disabled={busy} className="btn-siba-primary border-0">
                  {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Send className="mr-2 size-4" />}
                  Send invitation
                </Button>
              </div>
            </div>
          )}

          {mode === "bulk" && (
            <div>
              <Label className="text-ink mb-1.5 block text-sm font-medium">Email addresses</Label>
              <Textarea
                rows={6}
                value={bulk}
                onChange={(e) => setBulk(e.target.value)}
                placeholder={"One per line, or comma-separated:\nada@acme.com\ngrace@acme.com"}
                className="border-outline bg-surface-low resize-none"
              />
              <div className="mt-3 flex items-center justify-between">
                <span className="text-ink-muted text-xs">
                  {bulkEmails.length} valid email{bulkEmails.length === 1 ? "" : "s"}
                </span>
                <Button
                  onClick={submitBulk}
                  disabled={busy || bulkEmails.length === 0}
                  className="btn-siba-primary border-0"
                >
                  {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Send className="mr-2 size-4" />}
                  Invite {bulkEmails.length || ""}
                </Button>
              </div>
              <p className="text-ink-muted mt-2 text-xs">
                Everyone is invited as a regular user; promote roles later from the Organization
                page.
              </p>
            </div>
          )}

          {mode === "csv" && (
            <div>
              <label className="border-outline/70 hover:bg-surface-high/40 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-8 text-center transition-colors duration-200">
                <Upload className="text-ink-muted size-6" />
                <span className="text-ink text-sm font-medium">
                  {csvName || "Click to upload a CSV"}
                </span>
                <span className="text-ink-muted text-xs">Columns: firstName, lastName, email</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => onCsvFile(e.target.files?.[0])}
                />
              </label>
              <div className="mt-3 flex items-center justify-between">
                <a
                  href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`}
                  download="members-template.csv"
                  className="text-link text-xs font-medium hover:underline"
                >
                  Download template
                </a>
                <Button
                  onClick={submitCsv}
                  disabled={busy || csvRows.length === 0}
                  className="btn-siba-primary border-0"
                >
                  {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Send className="mr-2 size-4" />}
                  Invite {csvRows.length || ""}
                </Button>
              </div>
              {csvRows.length > 0 && (
                <p className="text-ink-muted mt-2 text-xs">
                  {csvRows.length} member{csvRows.length === 1 ? "" : "s"} ready to invite.
                </p>
              )}
            </div>
          )}

          <div className="bg-surface-high/60 text-ink-muted mt-6 flex items-start gap-2 rounded-lg p-3 text-xs leading-relaxed">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            Each invitee receives an email with a secure, single-use link. They choose their own
            password on that page — no passwords or links ever pass through this screen.
          </div>
        </div>

        {/* Results — what was queued this session */}
        <aside className="border-outline/70 bg-surface-lowest h-fit rounded-xl border p-5">
          <h2 className="text-ink flex items-center gap-2 text-sm font-semibold">
            <MailCheck className="text-link size-4" />
            Invitations this session
          </h2>
          {results.length === 0 ? (
            <p className="text-ink-muted mt-3 text-xs">
              Sent invitations appear here. Track delivery, resend or revoke them from the{" "}
              <Link href="/apps/organization" className="text-link hover:underline">
                Organization page
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {results.map((r, i) => (
                <li
                  key={`${r.email}-${i}`}
                  className="border-outline/60 rounded-lg border p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    {r.ok ? (
                      <Check className="text-success size-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="text-alert size-3.5 shrink-0" />
                    )}
                    <span className="text-ink min-w-0 flex-1 truncate font-medium">{r.email}</span>
                  </div>
                  <p className={cn("mt-1 pl-5", r.ok ? "text-ink-muted" : "text-alert")}>
                    {r.ok
                      ? r.alreadyMember
                        ? "Already an active member — no email sent."
                        : "Queued — the invitation email is on its way."
                      : r.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="text-ink-muted border-outline/50 mt-4 border-t pt-3 text-[11px] leading-relaxed">
            &quot;Queued&quot; means the email is being dispatched — check delivery status on the{" "}
            <Link href="/apps/organization" className="text-link hover:underline">
              Organization page
            </Link>{" "}
            if it doesn&apos;t arrive.
          </p>
        </aside>
      </div>
    </>
  )
}
