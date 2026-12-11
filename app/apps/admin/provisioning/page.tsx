"use client"

import { useCallback, useEffect, useState } from "react"
import { AlertTriangle, CheckCircle2, Clock, Loader2, RefreshCw, RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useNotifications } from "@/config/hooks/notification.hooks"
import {
  fetchProvisioningAttention,
  provisioningAge,
  ProvisioningStatus,
  PROVISIONING_STATUS_NAME,
  redriveProvisioning,
  type Provisioning,
} from "@/lib/provisioning"

/**
 * Provisioning — the operator's view.
 *
 * Two categories land here. Outright failures are the obvious one. The category
 * that actually matters is the quiet one: a request that was published to the bus
 * and never came back. That usually means a missing queue binding or a consumer
 * that died mid-scaffold — and because the provisioning exchange is `direct`, an
 * unroutable message is discarded silently, with no error on either side. Nothing
 * else in the platform reports it. From the customer's side it looks like "the
 * application never appeared".
 *
 * This is also the ONLY screen allowed to show `failureReason`: it is operator
 * text and can carry raw database errors.
 */

/** How long a request may sit in Dispatched/InProgress before it needs a human. */
const STUCK_PRESETS = [15, 30, 60, 180]

export default function ProvisioningAdminPage() {
  const notifications = useNotifications()
  const [rows, setRows] = useState<Provisioning[] | null>(null)
  const [stuckMinutes, setStuckMinutes] = useState(30)
  const [refreshing, setRefreshing] = useState(false)
  const [redriving, setRedriving] = useState<string | null>(null)
  const [denied, setDenied] = useState(false)

  const load = useCallback(async () => {
    setRefreshing(true)
    const data = await fetchProvisioningAttention(stuckMinutes)
    // The endpoint is platform-admin only; a null here is either that or the
    // service being unreachable. Say so rather than rendering an empty table,
    // which would read as "nothing is wrong".
    setDenied(data === null)
    setRows(data ?? [])
    setRefreshing(false)
  }, [stuckMinutes])

  useEffect(() => {
    void load()
  }, [load])

  const redrive = async (row: Provisioning) => {
    setRedriving(row.id)
    const res = await redriveProvisioning(row.id)
    setRedriving(null)
    if (res.error) {
      notifications.error(res.error)
    } else {
      notifications.success(res.message ?? "Queued for another attempt.")
    }
    void load()
  }

  const failed = rows?.filter((r) => r.status === ProvisioningStatus.Failed) ?? []
  const stuck = rows?.filter((r) => r.status !== ProvisioningStatus.Failed) ?? []

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-ink text-2xl font-semibold tracking-tight">
            Tenant provisioning
          </h1>
          <p className="text-ink-muted mt-1 text-sm">
            Requests that failed, or that have gone quiet — the application never reported back.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="border-outline/70 bg-surface-lowest flex items-center gap-1 rounded-md border p-1">
            {STUCK_PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setStuckMinutes(m)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors duration-200 ${
                  stuckMinutes === m
                    ? "gradient-primary text-white"
                    : "text-ink-muted hover:text-ink hover:bg-surface-high"
                }`}
                title={`Flag requests quiet for more than ${m} minutes`}
              >
                {m}m
              </button>
            ))}
          </div>
          <Button variant="outline" onClick={() => void load()} disabled={refreshing}>
            {refreshing ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 size-4" />
            )}
            Refresh
          </Button>
        </div>
      </div>

      {/* Re-drive is safe to press twice — say so, so nobody hesitates over it. */}
      <p className="text-ink-muted mt-4 flex items-start gap-2 text-xs leading-relaxed">
        <RotateCw className="mt-0.5 size-3.5 shrink-0" />
        Re-driving resets a request so the dispatch job republishes it. It is safe to press more
        than once — the applications are idempotent per organization and application — and it is not
        instant: the row returns to Pending and is picked up within about a minute.
      </p>

      {rows === null ? (
        <div className="mt-6 space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : denied ? (
        <div className="border-outline/70 bg-surface-lowest mt-6 rounded-xl border p-10 text-center">
          <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid size-14 place-items-center rounded-md">
            <AlertTriangle className="size-6" />
          </div>
          <h3 className="font-display text-ink mb-2 text-lg font-medium">Couldn&apos;t load</h3>
          <p className="text-ink-muted mx-auto max-w-md text-sm">
            This view is for platform administrators. If you are one, the subscription service may
            be unreachable — try again in a moment.
          </p>
        </div>
      ) : rows.length === 0 ? (
        <div className="border-outline/70 bg-surface-lowest mt-6 rounded-xl border p-10 text-center">
          <div className="bg-success/10 text-success mx-auto mb-4 grid size-14 place-items-center rounded-md">
            <CheckCircle2 className="size-6" />
          </div>
          <h3 className="font-display text-ink mb-2 text-lg font-medium">Nothing needs attention</h3>
          <p className="text-ink-muted mx-auto max-w-md text-sm">
            No failed requests, and nothing waiting longer than {stuckMinutes} minutes.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          <Section
            title="Failed"
            hint="The application reported that it could not provision the tenant."
            rows={failed}
            redriving={redriving}
            onRedrive={redrive}
          />
          <Section
            title={`Quiet for over ${stuckMinutes} minutes`}
            hint="Published but never reported back. Check that the application's queue is bound to its routing key — an unroutable message is discarded silently."
            rows={stuck}
            redriving={redriving}
            onRedrive={redrive}
          />
        </div>
      )}
    </>
  )
}

function Section({
  title,
  hint,
  rows,
  redriving,
  onRedrive,
}: {
  title: string
  hint: string
  rows: Provisioning[]
  redriving: string | null
  onRedrive: (row: Provisioning) => void
}) {
  if (rows.length === 0) return null

  return (
    <section>
      <h2 className="text-ink text-xs font-semibold tracking-wide uppercase">
        {title}
        <span className="text-ink-muted ml-2 font-normal normal-case">· {rows.length}</span>
      </h2>
      <p className="text-ink-muted mt-1 mb-3 text-xs">{hint}</p>

      <div className="border-outline/70 overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-surface-low text-ink-muted text-xs">
            <tr>
              <th className="px-4 py-2.5 font-medium">Organization</th>
              <th className="px-4 py-2.5 font-medium">Application</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Age</th>
              <th className="px-4 py-2.5 font-medium">Reason</th>
              <th className="px-4 py-2.5 font-medium">Reference</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-surface-high/60 transition-colors duration-200">
                <td className="text-ink px-4 py-3 font-medium">
                  {r.organizationName || r.organizationId}
                </td>
                <td className="text-ink-muted px-4 py-3 font-mono text-xs">{r.applicationSlug}</td>
                <td className="px-4 py-3">
                  <StatusChip status={r.status} />
                </td>
                <td className="text-ink-muted px-4 py-3 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-3.5" />
                    {provisioningAge(r.requestedAtUtc)}
                  </span>
                </td>
                <td className="text-ink-muted max-w-[26rem] px-4 py-3 text-xs">
                  {/* Operator text — deliberately raw, and deliberately only here. */}
                  {r.failureReason ?? "—"}
                </td>
                <td className="text-ink-muted px-4 py-3 font-mono text-[11px]">{r.id}</td>
                <td className="px-4 py-3 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onRedrive(r)}
                    disabled={redriving === r.id}
                  >
                    {redriving === r.id ? (
                      <Loader2 className="mr-2 size-3.5 animate-spin" />
                    ) : (
                      <RotateCw className="mr-2 size-3.5" />
                    )}
                    Re-drive
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function StatusChip({ status }: { status: number }) {
  const tone =
    status === ProvisioningStatus.Failed
      ? "bg-alert/10 text-alert"
      : status === ProvisioningStatus.Ready
        ? "bg-success/10 text-success"
        : "bg-warning/10 text-warning"

  return (
    <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${tone}`}>
      {PROVISIONING_STATUS_NAME[status] ?? status}
    </span>
  )
}
