"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import {
  AlertTriangle,
  AppWindow,
  Clock,
  Loader2,
  Package,
  Plug,
  Plus,
  RefreshCw,
  Settings,
} from "lucide-react"
import { storage } from "@sibaui/core"

import { Button } from "@/components/ui/button"
import { SectionHeader } from "@/components/section-header"
import { AppCard } from "@/components/app-card"
import { AppDetailModal } from "@/components/app-detail-modal"
import { AppsContentSkeleton } from "@/components/skeletons"
import { AppNoticeStrip, type AppNotice } from "@/components/app-notice-strip"
import { NotifyNote, SupportReference } from "@/components/provisioning-status"
import { useNotifications } from "@/config/hooks/notification.hooks"
import type { UserOrganization } from "@/types/organization"
import type { AppCard as AppCardData } from "@/lib/apps"
// One snapshot replaces the three separate lookups this page used to make
// (cards + subscriptions + plans): the expiry work needs them correlated, not
// merely fetched, and correlating them at the call site is what let My Apps and
// the app modal disagree about what someone owns.
import {
  fetchOrgSubscriptionSnapshot,
  formatTermDate,
  RENEWAL_PHASES,
  type AppSubscriptionPhase,
  type AppSubscriptionState,
} from "@/lib/app-subscription-state"
import { requestSeat } from "@/lib/seats"
import { requestRenewalInvoice } from "@/lib/payments"
import { fetchOrgOverview } from "@/lib/org-management"
import { ensureOrgContext } from "@/lib/enter-app"
import { cardProvisioningState, useOrgProvisioning } from "@/lib/provisioning"

export default function AppsPage() {
  const notifications = useNotifications()
  const router = useRouter()
  const [renewalBusy, setRenewalBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [orgData, setOrgData] = useState<UserOrganization | null>(null)
  /** Applications the org can open today. */
  const [apps, setApps] = useState<AppCardData[]>([])
  /**
   * Applications the org OWNS but cannot open — an unpaid first purchase, a
   * renewal that is due, an expired term.
   *
   * These used to be absent from this page entirely, because it was built from
   * the live-subscriptions endpoint alone. An expired application therefore
   * disappeared from My Apps, which is precisely where its owner goes looking
   * for it — and "gone" reads as "lost", not as "renew me". They now sit in the
   * same grid, deactivated and bordered in warning, and open their details
   * (where the renewal is) instead of launching.
   */
  const [lapsed, setLapsed] = useState<AppCardData[]>([])
  /** appId → what its subscription is worth right now. */
  const [states, setStates] = useState<Map<string, AppSubscriptionState>>(new Map())
  /** The card whose details/renewal sheet is open. */
  const [detailApp, setDetailApp] = useState<AppCardData | null>(null)
  /**
   * The lookup FAILED, as opposed to answering "you have none".
   *
   * These are two completely different facts and this page used to render both as
   * "No Applications Available" — an unreachable service, an expired token and an
   * empty account were pixel-identical, so a broken environment read as a lost
   * purchase.
   */
  const [loadFailed, setLoadFailed] = useState(false)

  // Which of these applications actually exist yet. The cards endpoint carries no
  // provisioning state, so this is a separate (BFF-batched) lookup that keeps
  // refreshing while anything is still being built.
  const { map: provisioning, loading: provisioningLoading } = useOrgProvisioning(
    orgData?.organizationId,
  )

  const load = useCallback(async (orgId: string | undefined) => {
    setLoading(true)
    if (!orgId) {
      setLoading(false)
      return
    }
    const snapshot = await fetchOrgSubscriptionSnapshot(orgId)
    setLoadFailed(snapshot.loadFailed)
    setApps(snapshot.liveCards)
    setLapsed(snapshot.lapsedCards)
    setStates(snapshot.states)
    setLoading(false)
  }, [])

  /**
   * Asks this organization's own administrators for a seat on a per-seat app.
   *
   * Reloads on success so the card flips to "Requested" from the server's answer
   * rather than from an optimistic local guess — if the request silently failed to
   * persist, an optimistic card would hide that until the next visit.
   */
  const requestSeatFor = useCallback(
    async (app: AppCardData) => {
      if (!app.organizationSubscriptionId) {
        notifications.error("We couldn't work out which subscription to request against.")
        return
      }

      // Who to email. Taken from the org's own member list rather than typed by the
      // requester, and used only for addressing — the in-app notice reaches the
      // admins regardless of what (if anything) is passed here.
      const overview = orgData?.organizationId
        ? await fetchOrgOverview(orgData.organizationId)
        : null
      const adminEmails = (overview?.data?.members ?? [])
        .filter((m) => (m.role === "Owner" || m.role === "Admin") && m.email)
        .map((m) => m.email)

      const result = await requestSeat(app.organizationSubscriptionId, undefined, adminEmails)
      if ("error" in result) {
        notifications.error(result.error)
        return
      }

      notifications.success(
        `Requested access to ${app.title}. Your organization's administrators will be notified.`,
      )
      await load(orgData?.organizationId)
    },
    [load, notifications, orgData?.organizationId],
  )

  useEffect(() => {
    void (async () => {
      // AWAIT the org context; do not sample it.
      //
      // `OrgContextBootstrap` populates `ouid` asynchronously, and on a fresh
      // sign-in or a new tab it is still in flight while this page mounts. The
      // previous version read sessionStorage once, got null, and settled into
      // "No Applications Available" — so a workspace mid-provisioning showed no
      // card and no "Setting up…" notice until you navigated away and came back,
      // which re-ran this effect late enough to win the race.
      //
      // `ensureOrgContext` is idempotent and returns on a sessionStorage read
      // when the context already exists, so the common path costs nothing.
      await ensureOrgContext()
      const org = storage.getJsonSession("ouid") as UserOrganization | null
      setOrgData(org)
      await load(org?.organizationId)
    })()
  }, [load])

  const phaseOf = (appId: string): AppSubscriptionPhase => states.get(appId)?.phase ?? "live"

  const provisioningStates = apps.map((a) => cardProvisioningState(provisioning, a.id))
  const settingUp = apps.filter((_, i) => provisioningStates[i] === "PROVISIONING")
  const failed = apps.filter((_, i) => provisioningStates[i] === "FAILED")

  // The three unpaid situations, told apart. They share a shape — a subscription
  // row, an open invoice, no access — and mean completely different things, so
  // each gets its own sentence rather than one "waiting for payment" banner.
  const lapsedStates = lapsed.map((a) => states.get(a.id)).filter(Boolean) as AppSubscriptionState[]
  const awaitingFirstPayment = lapsedStates.filter((s) => s.phase === "pending")
  const needingRenewal = lapsedStates.filter(
    (s) => s.phase === "renewal-due" || s.phase === "expired",
  )
  /**
   * STILL USABLE, but the term is running out — a renewal already invoiced, or a
   * live subscription inside its last fortnight.
   *
   * These are drawn from `apps` (the launchable set) rather than from the lapsed
   * one, because that is exactly what they are: working applications with a
   * deadline. The renewal invoice lands a week before the term ends, so this is
   * where a customer spends that week, and the banner is the only thing on the
   * page carrying a Renew button.
   *
   * `daysRemaining` can be NEGATIVE: the grace period keeps an app open past its
   * end date. That window is the last chance to renew without interruption,
   * which makes it the most useful warning here — but it has to be worded as an
   * overrun, not as "expires in -3 days".
   */
  const endingSoon = apps
    .map((a) => states.get(a.id))
    .filter(
      (s): s is AppSubscriptionState =>
        !!s &&
        (s.phase === "renewal-due" ||
          (s.phase === "live" && s.daysRemaining !== null && s.daysRemaining <= 14)),
    )
  const anyOverrun = endingSoon.some((s) => (s.daysRemaining ?? 0) < 0)

  /**
   * Renew now from a notice. One application → its modal, which raises the
   * renewal invoice if needed and opens checkout in place. Several → raise any
   * missing renewal invoices, then Billing, where they are all listed to pay.
   * Billing used to be the only destination, and a lapsed subscription with no
   * invoice landed on "You're all paid up" with nothing to pay.
   */
  const startRenewal = async (targets: AppSubscriptionState[]) => {
    if (renewalBusy) return
    if (targets.length === 1 && RENEWAL_PHASES.includes(targets[0].phase)) {
      const card = [...lapsed, ...apps].find((a) => a.id === targets[0].appId)
      if (card) {
        setDetailApp(card)
        return
      }
    }
    setRenewalBusy(true)
    const results = await Promise.all(
      targets
        .filter((t) => t.subscription && !t.openInvoice && RENEWAL_PHASES.includes(t.phase))
        .map((t) => requestRenewalInvoice(t.subscription!.id)),
    )
    setRenewalBusy(false)
    const failed = results.find((r) => r.error)
    if (failed?.error) notifications.error(failed.error)
    router.push("/apps/invoices")
  }

  const nameOf = (s: AppSubscriptionState) =>
    lapsed.find((a) => a.id === s.appId)?.title ??
    apps.find((a) => a.id === s.appId)?.title ??
    s.plan?.applicationName ??
    "an application"

  /**
   * Everything the customer needs to act on, as data rather than as five slabs
   * of markup. Ordered by consequence: access already lost, then access about to
   * be lost, then money outstanding, then things happening on our side.
   *
   * Each entry still collapses its own group ("3 of your applications need
   * renewing"), so the strip never has more entries than there are KINDS of
   * problem — and because the strip rotates through one slot, even that costs no
   * extra height.
   */
  const notices: AppNotice[] = []

  if (needingRenewal.length > 0)
    notices.push({
      id: "renewal-required",
      tone: "warning",
      Icon: RefreshCw,
      text:
        needingRenewal.length === 1
          ? `${nameOf(needingRenewal[0])} needs renewing`
          : `${needingRenewal.length} of your applications need renewing`,
      detail: `${
        needingRenewal.length === 1 && needingRenewal[0].endDate
          ? `The subscription ended on ${formatTermDate(needingRenewal[0].endDate)}. `
          : "Their subscription terms have ended. "
      }Access is paused, not lost — pay the renewal invoice and everything comes straight back.`,
      action: {
        label: renewalBusy ? "Preparing…" : "Renew now",
        onClick: () => void startRenewal(needingRenewal),
        busy: renewalBusy,
      },
    })

  if (endingSoon.length > 0)
    notices.push({
      id: "renewal-due",
      tone: "warning",
      Icon: Clock,
      text:
        endingSoon.length > 1
          ? `${endingSoon.length} subscriptions ${anyOverrun ? "are in their grace period" : "are due for renewal"}`
          : (endingSoon[0].daysRemaining ?? 0) < 0
            ? `${nameOf(endingSoon[0])} ran out on ${formatTermDate(endingSoon[0].endDate)} — you are in the grace period`
            : `${nameOf(endingSoon[0])} is due for renewal — it runs until ${formatTermDate(endingSoon[0].endDate)}`,
      detail: anyOverrun
        ? "Everything still opens for now, but access stops when the grace period is up. Renewing today avoids any interruption."
        : "Nothing changes in the meantime — carry on using them exactly as normal. We'll email you two days before the term ends.",
      action: {
        label: renewalBusy ? "Preparing…" : "Renew now",
        onClick: () => void startRenewal(endingSoon),
        busy: renewalBusy,
      },
    })

  if (awaitingFirstPayment.length > 0)
    notices.push({
      id: "awaiting-payment",
      tone: "warning",
      Icon: Clock,
      text:
        awaitingFirstPayment.length === 1
          ? `${nameOf(awaitingFirstPayment[0])} is waiting for payment`
          : `${awaitingFirstPayment.length} of your subscriptions are waiting for payment`,
      detail: `${
        awaitingFirstPayment.length === 1 ? "It won't" : "They won't"
      } open until the payment is confirmed. Settle the open invoice and we'll set the workspace up right away.`,
      action: { label: "Complete payment", href: "/apps/invoices" },
    })

  if (settingUp.length > 0)
    notices.push({
      id: "provisioning",
      tone: "info",
      Icon: Loader2,
      text: `We're setting up ${
        settingUp.length === 1 ? settingUp[0].title : `${settingUp.length} of your applications`
      }`,
      detail:
        "Each application gets its own dedicated workspace, which takes a few minutes to build. The card unlocks by itself the moment it's ready.",
      // The promise that we'll email them survives the move into the strip —
      // it is the reason someone feels safe closing the tab.
      extra: (
        <NotifyNote
          email={settingUp.map((a) => provisioning[a.id]?.notificationEmail).find(Boolean) ?? null}
          className="hidden shrink-0 xl:block"
        />
      ),
      dwellMs: 9000,
    })

  if (failed.length > 0)
    notices.push({
      id: "provisioning-failed",
      tone: "alert",
      Icon: AlertTriangle,
      text:
        failed.length === 1
          ? `We couldn't finish setting up ${failed[0].title}`
          : `We couldn't finish setting up ${failed.length} applications`,
      detail:
        "Our team has been notified. Your subscription and payment are unaffected — quote the reference if you contact support.",
      // Kept interactive rather than flattened into the sentence: the
      // provisioning id is the only thing support can search on, and it is
      // copyable here for exactly that reason.
      extra: (
        <div className="hidden shrink-0 flex-wrap gap-2 lg:flex">
          {failed.map((a) =>
            provisioning[a.id]?.id ? (
              <SupportReference key={a.id} id={provisioning[a.id].id} />
            ) : null,
          )}
        </div>
      ),
      dwellMs: 9000,
    })

  return (
    <>
      <SectionHeader
        title="My Apps"
        subtitle="Access your organization's applications and services"
        actions={
          <>
            <Button asChild variant="outline" className="flex items-center gap-2">
              <Link href="/apps/store">
                <Package className="h-4 w-4" />
                <span>App Store</span>
              </Link>
            </Button>
            {/* Request App — hidden for now, kept for when it comes back.
            The `Plus` import above is retained on purpose so restoring this is
            a plain uncomment.
            <Button asChild className="btn-siba-primary flex items-center gap-2 border-0">
              <Link href="/apps/request">
                <Plus className="h-4 w-4" />
                <span>Request App</span>
              </Link>
            </Button>
            */}
          </>
        }
      />

      {/* Hold the grid until provisioning has answered too: an unread map reads
          as "everything is ready", which would show every card as launchable for
          the split second before the real state lands. */}
      {loading || provisioningLoading ? (
        <AppsContentSkeleton />
      ) : (
        <div className="animate-fadeInUp">
          {/* Everything that wants attention, in ONE rotating slot of fixed
              height. These used to be five stacked panels, which pushed the app
              cards — the thing the page exists for — most of a screen down for
              anyone with applications in a few different states. */}
          <AppNoticeStrip notices={notices} />

          {apps.length + lapsed.length > 0 ? (
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 xl:grid-cols-4">
              {/* Live apps first — a click launches straight into them. No details
                  modal: there is nothing left to decide. Except when the tenant
                  isn't built yet, which is what `provisioning` gates. */}
              {apps.map((app, i) => (
                <AppCard
                  key={app.id}
                  app={app}
                  provisioning={provisioningStates[i]}
                  subscriptionPhase={phaseOf(app.id)}
                  // These are the usable ones by construction. Said explicitly
                  // so a renewal-due card here warns without ever refusing to
                  // open — the term still has time on it.
                  subscriptionUsable
                  onError={(m) => notifications.error(m)}
                  onRequestSeat={requestSeatFor}
                />
              ))}
              {/* Then the ones they own but can't open. `onOpen` is what makes
                  these clickable-but-not-launchable: the click opens the detail
                  modal, whose call-to-action is the renewal.

                  No `onRequestSeat` here, deliberately: a seat is an allocation
                  ON a live subscription, so there is nothing to request against a
                  term that has ended. Offering it would point the customer at an
                  administrator who cannot help them — the renewal is the only
                  move, and it is the one the modal leads with. */}
              {lapsed.map((app) => (
                <AppCard
                  key={app.id}
                  app={app}
                  subscriptionPhase={phaseOf(app.id)}
                  subscriptionUsable={false}
                  onOpen={() => setDetailApp(app)}
                  onError={(m) => notifications.error(m)}
                />
              ))}
            </div>
          ) : loadFailed ? (
            // NOT the same as owning nothing. Saying "you have no applications"
            // when the truth is "we couldn't ask" sends someone hunting for a
            // purchase that is sitting there perfectly intact.
            <div className="border-alert/40 bg-alert/5 rounded-xl border p-10 text-center">
              <div className="bg-alert/10 text-alert mx-auto mb-4 grid h-14 w-14 place-items-center rounded-md">
                <Plug className="h-6 w-6" />
              </div>
              <h3 className="font-display text-ink mb-2 text-lg font-medium">
                We couldn&apos;t load your applications
              </h3>
              <p className="text-ink-muted mx-auto mb-6 max-w-md text-sm">
                The subscription service didn&apos;t answer, so this list is unknown rather than
                empty — nothing has happened to your subscriptions.
              </p>
              <Button
                onClick={() => void load(orgData?.organizationId)}
                className="btn-siba-primary border-0"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Try again
              </Button>
            </div>
          ) : (
            <div className="glass-card p-10 text-center">
              <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid h-14 w-14 place-items-center rounded-md">
                <AppWindow className="h-6 w-6" />
              </div>
              <h3 className="font-display text-ink mb-2 text-lg font-medium">
                No Applications Available
              </h3>
              <p className="text-ink-muted mx-auto mb-6 max-w-md text-sm">
                Your organization {orgData?.organizationName ?? ""} doesn&apos;t have any
                applications yet.
              </p>
              <Button asChild className="btn-siba-primary border-0">
                <Link href="/apps/store">
                  <Package className="mr-2 h-4 w-4" />
                  Browse App Store
                </Link>
              </Button>
            </div>
          )}

          {/* Quick settings strip */}
          <div className="glass-card mt-10 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4 md:items-center">
                <div className="bg-surface-high text-link grid h-11 w-11 shrink-0 place-items-center rounded-md">
                  <Settings className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-ink text-lg font-medium">Application Settings</h3>
                  <p className="text-ink-muted text-sm">
                    Configure notifications, defaults, and permissions
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" className="border-outline text-ink hover:bg-surface-high bg-transparent">
                <Link href="/apps/settings">
                  <Settings className="mr-2 h-4 w-4" />
                  Manage Settings
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Details + renewal for a lapsed card. Reloads the grid on a paid renewal
          so the card moves back to the live half without a manual refresh. */}
      <AppDetailModal
        app={detailApp}
        onClose={() => setDetailApp(null)}
        onChanged={() => void load(orgData?.organizationId)}
      />
    </>
  )
}
