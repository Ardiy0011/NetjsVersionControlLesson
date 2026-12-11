"use client"

import Link from "next/link"
import { useState } from "react"
import { AlertCircle, ArrowLeft, Check, Package, Send } from "lucide-react"
import { storage } from "@sibaui/core"

import { SectionHeader } from "@/components/section-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { UserOrganization } from "@/types/organization"
import { SUB as SUB_PROXY } from "@/services/service"

const CATEGORIES = [
  "Finance & Accounting",
  "Business Intelligence",
  "Asset Management",
  "Human Resources",
  "Operations",
  "Other",
]

const URGENCIES = [
  { value: "low", label: "Low — nice to have" },
  { value: "normal", label: "Normal — within the quarter" },
  { value: "high", label: "High — blocking work" },
]

/**
 * A failed submit can come back in two shapes: the service's ResponseJson
 * envelope ({ state:false, message }), or ASP.NET's ProblemDetails
 * ({ errors: { Field: [msg] } }) — [ApiController] short-circuits model-state
 * failures with the latter before the action runs. Read both so the user gets
 * the real reason, not a generic one.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractError(json: any): string {
  if (json?.message) return json.message as string
  if (json?.errors && typeof json.errors === "object") {
    const first = Object.values(json.errors as Record<string, string[]>)
      .flat()
      .filter(Boolean)
    if (first.length) return first.join(" ")
  }
  if (json?.title) return json.title as string
  return "We couldn't submit your request. Please try again."
}

export default function RequestAppPage() {
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    name: "",
    category: "",
    urgency: "normal",
    seats: "",
    justification: "",
    notes: "",
  })

  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: "" }))
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = "Tell us which application you need."
    if (!form.category) next.category = "Pick a category."
    if (!form.justification.trim() || form.justification.trim().length < 15)
      next.justification = "Give us a sentence or two on why it's needed."
    if (form.seats && (!/^\d+$/.test(form.seats) || Number(form.seats) < 1))
      next.seats = "Enter a whole number of seats."
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitError(null)

    const org = storage.getJsonSession("ouid") as UserOrganization | undefined
    if (!org?.organizationId) {
      setSubmitError("Select an organization before requesting an application.")
      return
    }

    setSubmitting(true)
    const token = (storage.getJsonSession("oau") as { token?: string } | undefined)?.token
    try {
      const res = await fetch(`${SUB_PROXY}api/applicationrequest`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          organizationId: org.organizationId,
          organizationName: org.organizationName ?? "",
          applicationName: form.name.trim(),
          category: form.category,
          urgency: form.urgency,
          seats: form.seats ? Number(form.seats) : null,
          justification: form.justification.trim(),
          notes: form.notes || null,
        }),
      })
      const json = await res.json().catch(() => null)
      setSubmitting(false)
      // The envelope carries business failures on 200 too — branch on `state`.
      if (json?.state) {
        setSubmitted(true)
        return
      }
      setSubmitError(extractError(json))
    } catch {
      setSubmitting(false)
      setSubmitError("We couldn't reach the server. Please check your connection and try again.")
    }
  }

  if (submitted) {
    return (
      <main className="flex-1">
        <div className="max-w-2xl">
          <div className="glass-card animate-fadeInUp p-10 text-center">
            <div className="bg-success/10 text-success mx-auto mb-4 grid size-14 place-items-center rounded-md">
              <Check className="size-6" />
            </div>
            <h2 className="font-display text-ink mb-2 text-lg font-medium">Request submitted</h2>
            <p className="text-ink-muted mx-auto mb-6 max-w-md text-sm">
              We&apos;ve captured your request for <span className="text-ink font-medium">{form.name}</span>.
              An administrator will review it and get back to you.
            </p>
            <div className="flex justify-center gap-2">
              <Button asChild variant="outline">
                <Link href="/apps">Back to My Apps</Link>
              </Button>
              <Button
                className="btn-siba-primary border-0"
                onClick={() => {
                  setForm({ name: "", category: "", urgency: "normal", seats: "", justification: "", notes: "" })
                  setSubmitted(false)
                }}
              >
                Request another
              </Button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1">
      <div className="max-w-3xl">
        <SectionHeader
          title="Request an application"
          subtitle="Ask an administrator to add an app to your organization"
          actions={
            <Button asChild variant="outline" className="flex items-center gap-2">
              <Link href="/apps">
                <ArrowLeft className="size-4" />
                Back
              </Link>
            </Button>
          }
        />

        <form onSubmit={handleSubmit} className="glass-card p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="name" className="text-ink mb-2 block text-sm font-medium">
                Application <span className="text-alert">*</span>
              </Label>
              <Input
                id="name"
                placeholder="e.g. Siba Finance"
                value={form.name}
                onChange={(e) => set("name")(e.target.value)}
                className="border-outline bg-surface-lowest"
                aria-invalid={!!errors.name}
              />
              {errors.name && <p className="text-alert mt-1.5 text-xs">{errors.name}</p>}
            </div>

            <div>
              <Label className="text-ink mb-2 block text-sm font-medium">
                Category <span className="text-alert">*</span>
              </Label>
              <Select value={form.category} onValueChange={set("category")}>
                <SelectTrigger className="border-outline bg-surface-lowest w-full" aria-invalid={!!errors.category}>
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && <p className="text-alert mt-1.5 text-xs">{errors.category}</p>}
            </div>

            <div>
              <Label className="text-ink mb-2 block text-sm font-medium">Urgency</Label>
              <Select value={form.urgency} onValueChange={set("urgency")}>
                <SelectTrigger className="border-outline bg-surface-lowest w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {URGENCIES.map((u) => (
                    <SelectItem key={u.value} value={u.value}>
                      {u.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="seats" className="text-ink mb-2 block text-sm font-medium">
                Seats needed
              </Label>
              <Input
                id="seats"
                inputMode="numeric"
                placeholder="e.g. 10"
                value={form.seats}
                onChange={(e) => set("seats")(e.target.value)}
                className="border-outline bg-surface-lowest"
                aria-invalid={!!errors.seats}
              />
              {errors.seats && <p className="text-alert mt-1.5 text-xs">{errors.seats}</p>}
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="justification" className="text-ink mb-2 block text-sm font-medium">
                Why do you need it? <span className="text-alert">*</span>
              </Label>
              <Textarea
                id="justification"
                rows={4}
                placeholder="What problem does this solve for your team?"
                value={form.justification}
                onChange={(e) => set("justification")(e.target.value)}
                className="border-outline bg-surface-lowest resize-none"
                aria-invalid={!!errors.justification}
              />
              {errors.justification && <p className="text-alert mt-1.5 text-xs">{errors.justification}</p>}
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="notes" className="text-ink mb-2 block text-sm font-medium">
                Anything else
              </Label>
              <Textarea
                id="notes"
                rows={3}
                placeholder="Optional context, links, or a preferred start date"
                value={form.notes}
                onChange={(e) => set("notes")(e.target.value)}
                className="border-outline bg-surface-lowest resize-none"
              />
            </div>
          </div>

          {submitError && (
            <div className="bg-alert/10 text-alert mt-5 flex items-start gap-2 rounded-md p-3 text-xs">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="border-outline/50 mt-6 flex items-center justify-between border-t pt-5">
            <p className="text-ink-muted flex items-center gap-2 text-xs">
              <Package className="size-3.5" />
              Already available? Check the{" "}
              <Link href="/apps/store" className="text-link hover:underline">
                App Store
              </Link>
              .
            </p>
            <Button type="submit" disabled={submitting} className="btn-siba-primary flex items-center gap-2 border-0">
              <Send className="size-4" />
              {submitting ? "Submitting…" : "Submit request"}
            </Button>
          </div>
        </form>
      </div>
    </main>
  )
}
