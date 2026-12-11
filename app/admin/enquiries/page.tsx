"use client"

/**
 * Admin inbox for public enquiries.
 *
 * Both landing-page forms — the Contact Us section and the FAQ "Ask a Question"
 * popover — post to /api/contact, which forwards to the subscription service and
 * stores a ContactMessage. This is the other half of that flow: the screen that
 * reads them back and moves them through triage.
 *
 * Reads and writes go through /api/proxy/sub so the bearer token is attached
 * server-side; the endpoints behind it require the PlatformAdmin policy.
 */

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ReusableDataTable } from "@/components/ui/reusable-data-table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
  CONTACT_STATUS_LABELS,
  ContactMessage,
  ContactMessageStatus,
} from "@/types/contact-message"
import { ColumnDef } from "@tanstack/react-table"
import { AlertCircle, Inbox, Loader2, RefreshCw } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"

const API_BASE = "/api/proxy/sub/api/ContactMessage"

/** Colour the triage state so an unworked inbox reads at a glance. */
const STATUS_VARIANT: Record<ContactMessageStatus, "default" | "secondary" | "outline"> = {
  [ContactMessageStatus.New]: "default",
  [ContactMessageStatus.Read]: "secondary",
  [ContactMessageStatus.Responded]: "outline",
  [ContactMessageStatus.Archived]: "outline",
}

/** "Contact Us" / "Ask a Question" — the raw source keys mean nothing to an admin. */
const SOURCE_LABELS: Record<string, string> = {
  "contact-section": "Contact Us",
  "ask-tooltip": "Ask a Question",
}

function formatReceived(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function EnquiriesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  /* The enquiry open in the triage dialog, if any. */
  const [selected, setSelected] = useState<ContactMessage | null>(null)
  const [draftStatus, setDraftStatus] = useState<ContactMessageStatus>(ContactMessageStatus.New)
  const [draftNotes, setDraftNotes] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  /* Which triage state the list is filtered to; "all" shows everything. */
  const [statusFilter, setStatusFilter] = useState<string>("all")

  const loadMessages = useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const res = await fetch(API_BASE, { cache: "no-store" })
      if (res.status === 401 || res.status === 403) {
        setLoadError("You need platform administrator access to view enquiries.")
        setMessages([])
        return
      }
      if (!res.ok) throw new Error(`Request failed with ${res.status}`)

      const json = await res.json().catch(() => null)
      // The service wraps collections in ResponseJson; tolerate a bare array too.
      const rows: ContactMessage[] = Array.isArray(json) ? json : (json?.data ?? [])
      if (!Array.isArray(rows)) throw new Error("Unexpected response shape")

      // Newest first — an inbox is read from the top.
      setMessages(
        [...rows].sort(
          (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime(),
        ),
      )
    } catch {
      setLoadError("We couldn't load enquiries. Is the subscription service running?")
      setMessages([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadMessages()
  }, [loadMessages])

  const openEnquiry = (row: ContactMessage) => {
    setSelected(row)
    // Opening a new enquiry means it has been seen — offer Read as the next step
    // rather than making the admin restate the status they just observed.
    setDraftStatus(
      row.status === ContactMessageStatus.New ? ContactMessageStatus.Read : row.status,
    )
    setDraftNotes(row.responseNotes ?? "")
    setSaveError(null)
  }

  const saveTriage = async () => {
    if (!selected?.id) return
    setIsSaving(true)
    setSaveError(null)
    try {
      const res = await fetch(`${API_BASE}/${selected.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: draftStatus,
          responseNotes: draftNotes.trim() === "" ? null : draftNotes.trim(),
        }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || json?.state === false) {
        setSaveError(json?.message ?? "That update didn't go through. Please try again.")
        return
      }

      // Reflect the change locally so the table updates without a full reload.
      setMessages((current) =>
        current.map((m) =>
          m.id === selected.id
            ? { ...m, status: draftStatus, responseNotes: draftNotes.trim() || null }
            : m,
        ),
      )
      setSelected(null)
    } catch {
      setSaveError("We couldn't reach the service. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  const visible = useMemo(
    () =>
      statusFilter === "all"
        ? messages
        : messages.filter((m) => String(m.status) === statusFilter),
    [messages, statusFilter],
  )

  const newCount = useMemo(
    () => messages.filter((m) => m.status === ContactMessageStatus.New).length,
    [messages],
  )

  const columns: ColumnDef<ContactMessage>[] = [
    {
      accessorKey: "receivedAt",
      header: "Received",
      cell: ({ row }) => formatReceived(row.original.receivedAt),
    },
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => row.original.phone || "—",
    },
    {
      accessorKey: "source",
      header: "Source",
      cell: ({ row }) => {
        const source = row.original.source
        return source ? (SOURCE_LABELS[source] ?? source) : "—"
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={STATUS_VARIANT[row.original.status] ?? "outline"}>
          {CONTACT_STATUS_LABELS[row.original.status] ?? "Unknown"}
        </Badge>
      ),
    },
  ]

  return (
    <div className="container mx-auto space-y-6 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Enquiries</h1>
          <p className="text-muted-foreground">
            Messages from the landing page contact form and the FAQ question popover.
            {newCount > 0 && (
              <span className="ml-2 text-blue-600">({newCount} new)</span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[170px]">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.values(ContactMessageStatus)
                .filter((v): v is ContactMessageStatus => typeof v === "number")
                .map((value) => (
                  <SelectItem key={value} value={String(value)}>
                    {CONTACT_STATUS_LABELS[value]}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <Button
            onClick={() => void loadMessages()}
            variant="outline"
            className="gap-2"
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle>Enquiry Inbox</CardTitle>
          <CardDescription>
            Select an enquiry to read it in full and record what was done about it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadError ? (
            <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {loadError}
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading enquiries…
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground">
              <Inbox className="h-8 w-8" />
              <p>No enquiries yet.</p>
            </div>
          ) : (
            <ReusableDataTable
              columns={columns}
              data={visible}
              searchKey="name"
              searchPlaceholder="Search enquiries..."
              enableSearch={true}
              enableColumnVisibility={true}
              enablePagination={true}
              pageSize={10}
              onRowClick={openEnquiry}
              rowIdAccessor="id"
            />
          )}
        </CardContent>
      </Card>

      {/* Read the enquiry in full and move it through triage. */}
      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Enquiry from {selected?.name}</DialogTitle>
          </DialogHeader>

          {selected && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Email</p>
                  <p className="font-medium break-all">{selected.email}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p className="font-medium">{selected.phone || "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Received</p>
                  <p className="font-medium">{formatReceived(selected.receivedAt)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Source</p>
                  <p className="font-medium">
                    {selected.source ? (SOURCE_LABELS[selected.source] ?? selected.source) : "—"}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-1 text-sm text-muted-foreground">Message</p>
                <p className="whitespace-pre-wrap rounded-md bg-muted p-3 text-sm">
                  {selected.message}
                </p>
              </div>

              <Separator />

              <div className="grid gap-3 sm:grid-cols-[170px_1fr]">
                <div>
                  <p className="mb-1 text-sm text-muted-foreground">Status</p>
                  <Select
                    value={String(draftStatus)}
                    onValueChange={(v) => setDraftStatus(Number(v) as ContactMessageStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(ContactMessageStatus)
                        .filter((v): v is ContactMessageStatus => typeof v === "number")
                        .map((value) => (
                          <SelectItem key={value} value={String(value)}>
                            {CONTACT_STATUS_LABELS[value]}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="mb-1 text-sm text-muted-foreground">
                    Response notes <span className="opacity-70">(optional)</span>
                  </p>
                  <Textarea
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="What was done about this enquiry?"
                    maxLength={2000}
                    rows={3}
                  />
                </div>
              </div>

              {saveError && (
                <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {saveError}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSelected(null)} disabled={isSaving}>
                  Cancel
                </Button>
                <Button onClick={() => void saveTriage()} disabled={isSaving} className="gap-2">
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
