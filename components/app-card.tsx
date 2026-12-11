"use client"

import { useState } from "react"
import { AlertTriangle, AppWindow, Building2, Clock, CloudOff, ExternalLink, Globe, Loader2, Lock, RefreshCw, User } from "lucide-react"
import { getIcon } from "@/utils/icons"
import { launchApp, needsSeat, type AppAudience, type AppCard as AppCardData } from "@/lib/apps"
import { cardFxClass, useCardStyle } from "@/lib/card-style"
import { OfflineBadge, ProvisioningBadge } from "@/components/provisioning-status"
import type { ProvisioningState } from "@/lib/provisioning"
import type { AppSubscriptionPhase } from "@/lib/app-subscription-state"

/** A tiny badge telling whether an app targets individuals, organizations, or both. */
export function AudienceBadge({ audience }: { audience: AppAudience }) {
  const map = {
    Individual: { Icon: User, label: "Individual", cls: "text-link bg-link/10" },
    Organization: { Icon: Building2, label: "Organization", cls: "text-module-assets bg-module-assets/10" },
    Both: { Icon: Globe, label: "Anyone", cls: "text-ink-muted bg-surface-high" },
  } as const
  const { Icon, label, cls } = map[audience]
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium ${cls}`}
      title={`Available to: ${label}`}
    >
      <Icon className="size-3" />
      {label}
    </span>
  )
}

/**
 * Why a card the organization owns won't open — stated in the badge slot, in the
 * words the customer needs to act on.
 *
 * "Renewal required" and "Expired" are deliberately separate from "Awaiting
 * payment". They describe a subscription that WAS paid for and has run its term;
 * the third describes one that never was. Showing the same badge for both is
 * what made a lapsed customer think their original purchase had failed.
 */
function SubscriptionBadge({
  phase,
  usable,
}: {
  phase: AppSubscriptionPhase
  usable: boolean
}) {
  const { Icon, label } =
    phase === "expired"
      ? { Icon: RefreshCw, label: "Expired" }
      : phase === "renewal-due"
        ? // "Renewal due" while it still opens, "Renewal required" once it does
          // not. The first is a reminder, the second is a blocker, and using the
          // stronger word for both told customers with a week of paid access left
          // that something was already wrong.
          { Icon: RefreshCw, label: usable ? "Renewal due" : "Renewal required" }
        : { Icon: Clock, label: "Awaiting payment" }
  return (
    <span
      className="text-warning bg-warning/10 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium"
      title={
        phase === "pending"
          ? "The first payment for this subscription hasn't been confirmed"
          : usable
            ? "A renewal is due — this still opens as normal in the meantime"
            : "This subscription's term has ended — renew to restore access"
      }
    >
      <Icon className="size-3" />
      {label}
    </span>
  )
}

function appIcon(icon: string | null | undefined, size = 22) {
  if (icon) {
    const I = getIcon(icon)
    if (I) return <I size={size} />
  }
  return <AppWindow style={{ width: size, height: size }} />
}

/**
 * A square application card.
 *
 * Structure (outer → in):
 *  - an outer wrapper with a 15px pad and a TRANSPARENT 2px border. On hover the
 *    border turns light-blue and the wrapper lifts — the *wrapper* is what reacts,
 *    not the inner card, so the currently-hovered card stands out cleanly.
 *  - the inner card is static and square: a darkish-grey media band on top
 *    (the cover image alone), then an identity row pairing the app's logo with
 *    its title and description, and the audience badge.
 *
 * It never receives a URL — clicking asks the server to resolve the destination
 * for this id and redirects (intentional-redirect safety).
 *
 * `onOpen` overrides that click. My Apps omits it, so a card launches straight
 * into the app; the App Store passes it to open the details/subscribe modal
 * instead. The hover hint follows suit so the card never promises details it
 * won't show.
 *
 * `provisioning` gates the launch. A subscription can be Active while the tenant
 * database is still being built, and the card is the last thing standing between
 * a customer and a broken application — so a card that isn't ready stays visible
 * (hiding it reads as "my purchase failed") but does not open.
 *
 * `app.online` gates it the same way, for the same reason, on a different cause: the platform
 * health poller has found the application unreachable. Two distinct states worth telling apart —
 * provisioning is "not built for you yet, this is progress", offline is "built, currently down,
 * this is a fault" — so they get different wording even though the treatment is identical.
 *
 * `subscriptionPhase` is the fourth cause, and the one where the card MUST stay
 * on the grid. My Apps is built from live subscriptions only, so an expired
 * application used to disappear from it entirely — indistinguishable from a
 * purchase that was never made, at exactly the moment the customer is looking
 * for the thing they bought. It now stays put, wearing the warning border and a
 * deactivated treatment, and opens its details (where the renewal lives) rather
 * than launching.
 *
 * PRECEDENCE, when several apply at once: subscription → seat → provisioning →
 * offline. Each step is a fact about a wider thing than the next, and naming the
 * narrower one first sends the customer to the wrong person. A lapsed
 * subscription has no seats to assign, so offering "request access" to someone
 * whose organization stopped paying points them at an administrator who cannot
 * help them — the same trap the seat case avoids by outranking "temporarily
 * unavailable".
 */
export function AppCard({
  app,
  onError,
  onOpen,
  onRequestSeat,
  provisioning = "READY",
  subscriptionPhase = "live",
  subscriptionUsable = true,
}: {
  app: AppCardData
  onError?: (message: string) => void
  onOpen?: (app: AppCardData) => void | Promise<void>
  /**
   * Raise a seat request for this app. Supplied by My Apps; when absent a seatless
   * card is simply locked, with no way to ask.
   */
  onRequestSeat?: (app: AppCardData) => void | Promise<void>
  provisioning?: ProvisioningState
  /**
   * Where this org's subscription for the app stands — drives the WARNING
   * treatment (border, badge, hint) and nothing else.
   */
  subscriptionPhase?: AppSubscriptionPhase
  /**
   * Whether the subscription still permits opening it. Separate from the phase
   * on purpose: a renewal falls due a week before the term ends, so
   * `renewal-due` is very often still perfectly launchable. Tying the lockout to
   * the phase withdrew access customers had paid for — the card went orange and
   * refused to open while a week of the term remained.
   */
  subscriptionUsable?: boolean
}) {
  const [launching, setLaunching] = useState(false)
  // The user-chosen interaction template (Card style page); default = the
  // shipped tilt-frame treatment.
  const cardFx = cardFxClass(useCardStyle())

  // Details are never gated — only launching is. So a store card (which opens a
  // modal) stays clickable regardless of the tenant's state.
  const offline = app.online === false

  /**
   * The subscription wants attention — expiring, expired, or never paid for.
   * This drives the LOOK only.
   */
  const lapsed = subscriptionPhase === "renewal-due" || subscriptionPhase === "expired"
  const unpaid = subscriptionPhase === "pending"
  const needsAttention = lapsed || unpaid

  /**
   * ...and this drives the BEHAVIOUR. Only a subscription that no longer permits
   * access stops the card opening; one that merely needs renewing keeps its
   * warning treatment and still launches on click, which is what a customer with
   * days left on their term expects and is entitled to.
   */
  const dormant = needsAttention && !subscriptionUsable

  // A reason a card cannot be opened that the user can DO something about: the
  // organization subscribes, but no seat has been given to them. Distinct from
  // provisioning ("not built yet") and offline ("built, down") — those are the
  // platform's problem, this one is their administrator's. Suppressed while the
  // subscription itself is dormant: there are no seats to hand out on a term
  // that has ended.
  const seatMissing = !dormant && !onOpen && needsSeat(app)
  const seatRequested = app.seatRequestStatus === "Pending"

  const blocked = seatMissing || (!onOpen && (provisioning !== "READY" || offline))

  const open = async () => {
    if (launching || blocked) return
    setLaunching(true)
    if (onOpen) {
      await onOpen(app)
      setLaunching(false)
      return
    }
    // No details handler and no live term: there is nothing to launch into. The
    // launch would fail at the server anyway; failing here keeps the customer
    // from reading an entitlement error as an outage.
    if (dormant) {
      setLaunching(false)
      onError?.(hint.replace(" →", ""))
      return
    }
    const err = await launchApp(app.id)
    setLaunching(false)
    if (err) onError?.(err)
  }

  // Ordered by what the customer should do about it — see PRECEDENCE above. The
  // subscription comes first because it is the widest fact: an app whose term has
  // run out has no seat to be missing, nothing to be provisioning and no uptime
  // worth reporting. The seat case comes next because it is the only remaining
  // one with an action attached; telling someone their app is "temporarily
  // unavailable" when in truth they were never given a seat sends them to support
  // who cannot help them.
  const hint = dormant
    ? subscriptionPhase === "expired"
      ? "Expired — renew to restore access →"
      : unpaid
        ? "Awaiting payment →"
        : "Renewal required →"
    : seatMissing
      ? seatRequested
        ? "Requested — waiting for your admin"
        : "No seat assigned"
      : blocked
        ? provisioning === "FAILED"
          ? "Setup failed — contact support"
          : provisioning !== "READY"
            ? "Available once setup finishes"
            : "Temporarily unavailable — try again shortly"
        : onOpen
          ? "View details →"
          : // Still usable. It opens, so the hint says so — the renewal is carried
            // by the badge and the border, which warn without getting in the way.
            "Open app →"

  return (
    <button
      type="button"
      onClick={open}
      disabled={launching || blocked}
      aria-busy={launching}
      aria-disabled={blocked}
      title={blocked || needsAttention ? hint : undefined}
      className={`group ${blocked ? "" : cardFx} block w-full rounded-lg p-[15px] text-left disabled:cursor-wait ${blocked ? "cursor-not-allowed" : ""}`}
    >
      {/* Inner card — static (no hover of its own), square footprint. A card that
          can't be opened reads back at reduced strength rather than disappearing.

          A subscription needing attention gets the WARNING border rather than the
          neutral one: it is the one state the customer can fix themselves, and it
          should look like it wants attention, not like it is broken. The border
          appears whether or not the app still opens — that is the early warning —
          while the faded treatment below is reserved for one that genuinely
          won't. */}
      <div
        className={`bg-surface-lowest flex aspect-square flex-col overflow-hidden rounded-md border transition-colors duration-200 ${
          needsAttention
            ? "border-warning/60 group-hover:border-warning"
            : blocked
              ? "border-outline/60 opacity-70"
              : "border-outline/60 group-hover:border-primary/50"
        }`}
      >
        {/* Media band — purely the app's COVER image (imageUrl), else the tonal
            placeholder. Nothing rides on top of it: the logo belongs with the
            name, below. */}
        <div className="media-placeholder relative flex basis-[46%] items-center justify-center overflow-hidden">
          {app.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={app.imageUrl}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover ${
                // Desaturated, not hidden — the app is still theirs, just not
                // open for business. Reads as "switched off" at a glance without
                // making the card look like a loading failure.
                dormant ? "opacity-45 grayscale" : ""
              }`}
              loading="lazy"
            />
          )}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col p-3.5">
          {/* Identity — the app's logo (iconUrl), or its icon-key glyph, reads
              alongside the name and description the way an app listing does. */}
          <div className="flex items-start gap-2.5">
            <span
              className={`border-outline/60 bg-surface-low grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border ${
                dormant ? "opacity-60 grayscale" : ""
              }`}
            >
              {app.iconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={app.iconUrl} alt="" className="size-full object-cover" loading="lazy" />
              ) : (
                <span className="text-link">{appIcon(app.icon, 18)}</span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className={`truncate font-medium ${dormant ? "text-ink-muted" : "text-ink"}`}>
                {app.title}
              </h3>
              {app.description && (
                <p className="text-ink-muted mt-0.5 line-clamp-2 text-xs leading-relaxed">
                  {app.description}
                </p>
              )}
            </div>
          </div>
          {/* Action affordance — reserves its space (no layout shift). Always on
              when blocked or dormant: the reason the card won't open is not a
              hover detail. */}
          <span
            className={`mt-1 text-[11px] font-medium transition-opacity duration-200 ${
              dormant
                ? "text-warning opacity-100"
                : blocked
                  ? provisioning === "FAILED" || offline
                    ? "text-alert opacity-100"
                    : "text-ink-muted opacity-100"
                  : // A usable card behaves normally even when its renewal is due:
                    // the hint stays a hover affordance rather than shouting, because
                    // the answer to "can I use this?" is yes.
                    "text-link opacity-0 group-hover:opacity-100"
            }`}
          >
            {hint}
          </span>
          <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
            {/* Same precedence as the hint. The subscription wins over everything:
                an app the organization has no live term for has nothing meaningful
                to say about seats, its build, or its uptime. A missing seat then
                wins over provisioning and health — it is a fact about this person,
                not about the app. */}
            {needsAttention ? (
              <SubscriptionBadge phase={subscriptionPhase} usable={subscriptionUsable} />
            ) : seatMissing ? (
              <span className="bg-surface-high text-ink-muted inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                <Lock className="size-3" />
                No seat
              </span>
            ) : blocked ? (
              provisioning !== "READY" ? (
                <ProvisioningBadge state={provisioning} />
              ) : (
                <OfflineBadge />
              )
            ) : (
              <AudienceBadge audience={app.audience} />
            )}
            {launching ? (
              <Loader2 className="text-link size-4 animate-spin" />
            ) : dormant && lapsed ? (
              <RefreshCw className="text-warning size-4" />
            ) : dormant && unpaid ? (
              <Clock className="text-warning size-4" />
            ) : seatMissing ? (
              // The one blocked state with something to do about it. Rendered as a
              // span, not a button — the card is already a <button> and nesting one
              // inside it is invalid HTML; the click is intercepted below instead.
              onRequestSeat && !seatRequested ? (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation()
                    void onRequestSeat(app)
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return
                    e.preventDefault()
                    e.stopPropagation()
                    void onRequestSeat(app)
                  }}
                  className="border-outline/70 text-link hover:border-primary/60 hover:bg-surface-high cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium transition-colors duration-200"
                >
                  Request access
                </span>
              ) : (
                <Clock className="text-ink-muted size-4" />
              )
            ) : blocked ? (
              provisioning === "FAILED" ? (
                <AlertTriangle className="text-alert size-4" />
              ) : offline && provisioning === "READY" ? (
                // Not a spinner: nothing is in progress on the customer's behalf, and a spinner
                // would promise a wait that ends on its own in a way this one might not.
                <CloudOff className="text-alert size-4" />
              ) : (
                <Loader2 className="text-link size-4 animate-spin" />
              )
            ) : (
              <ExternalLink className="text-ink-muted group-hover:text-link size-4 transition-colors duration-200" />
            )}
          </div>
        </div>
      </div>
    </button>
  )
}
