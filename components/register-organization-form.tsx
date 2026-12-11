"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { navPath } from "@/services/service"
import { AlertCircle, Building2 } from "lucide-react"
import { storage } from "@sibaui/core"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { createCompany, switchOrganization } from "@/lib/organizations"

/**
 * Organization onboarding — the "individual → team" upgrade.
 *
 * Fields + submit only, with NO outer card, so it drops straight into a page's
 * content area exactly like every other page. Callers supply their own header
 * chrome (SectionHeader, etc.) around it.
 *
 * On success we immediately switch into the new org so the session's `org_type`
 * becomes Company; otherwise the token stays Personal and company features
 * (members, seats) remain locked.
 */
export function RegisterOrganizationForm({ cancelHref = "/apps" }: { cancelHref?: string }) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    name: "",
    description: "",
    email: "",
    phoneNumber: "",
    countryName: "",
  })

  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: "" }))
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = "Give your organization a name."
    else if (form.name.trim().length > 150) next.name = "That name is too long (max 150)."
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      next.email = "That doesn't look like an email address."
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setError(null)
    setSubmitting(true)

    const { organizationId, error: createErr } = await createCompany({
      name: form.name.trim(),
      description: form.description || undefined,
      email: form.email || undefined,
      phoneNumber: form.phoneNumber || undefined,
      countryName: form.countryName || undefined,
    })

    if (createErr) {
      setSubmitting(false)
      setError(createErr)
      return
    }

    // Create → switch, in one flow. Without the switch the token is stale.
    if (organizationId) {
      const switchErr = await switchOrganization(organizationId)
      if (switchErr) {
        setSubmitting(false)
        setError(`Organization created, but we couldn't switch into it: ${switchErr}`)
        return
      }
      storage.setJsonSession("ouid", {
        organizationId,
        organizationName: form.name.trim(),
      })
      // Congrats page — and if a subscribe attempt brought them here, it sends
      // them straight back to complete that purchase. Hard nav so the whole app
      // picks up the re-minted Company session.
      window.location.assign(navPath("/apps/register-organization/success"))
      return
    }

    setSubmitting(false)
    router.push(cancelHref)
  }

  return (
    <form onSubmit={submit} className="max-w-2xl">
      {/* Intro strip — tonal, not a card, so the form sits flush in the content. */}
      <div className="bg-surface-high/50 mb-6 flex items-start gap-3 rounded-lg p-4">
        <span className="gradient-primary grid size-10 shrink-0 place-items-center rounded-md">
          <Building2 className="size-5 text-white" />
        </span>
        <p className="text-ink-muted text-sm leading-relaxed">
          You&apos;ll become the first member. You can keep using your personal workspace and switch
          between them at any time.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="org-name" className="text-ink mb-2 block text-sm font-medium">
            Organization name <span className="text-alert">*</span>
          </Label>
          <Input
            id="org-name"
            placeholder="e.g. Acme Ltd"
            value={form.name}
            onChange={(e) => set("name")(e.target.value)}
            className="border-outline bg-surface-lowest"
            aria-invalid={!!errors.name}
          />
          {errors.name && <p className="text-alert mt-1.5 text-xs">{errors.name}</p>}
        </div>

        <div>
          <Label htmlFor="org-email" className="text-ink mb-2 block text-sm font-medium">
            Contact email
          </Label>
          <Input
            id="org-email"
            placeholder="billing@acme.com"
            value={form.email}
            onChange={(e) => set("email")(e.target.value)}
            className="border-outline bg-surface-lowest"
            aria-invalid={!!errors.email}
          />
          {errors.email && <p className="text-alert mt-1.5 text-xs">{errors.email}</p>}
        </div>

        <div>
          <Label htmlFor="org-phone" className="text-ink mb-2 block text-sm font-medium">
            Phone
          </Label>
          <Input
            id="org-phone"
            placeholder="+233 …"
            value={form.phoneNumber}
            onChange={(e) => set("phoneNumber")(e.target.value)}
            className="border-outline bg-surface-lowest"
          />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="org-country" className="text-ink mb-2 block text-sm font-medium">
            Country
          </Label>
          <Input
            id="org-country"
            placeholder="Ghana"
            value={form.countryName}
            onChange={(e) => set("countryName")(e.target.value)}
            className="border-outline bg-surface-lowest"
          />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="org-desc" className="text-ink mb-2 block text-sm font-medium">
            What does your organization do?
          </Label>
          <Textarea
            id="org-desc"
            rows={3}
            placeholder="Optional — a short description"
            value={form.description}
            onChange={(e) => set("description")(e.target.value)}
            className="border-outline bg-surface-lowest resize-none"
          />
        </div>
      </div>

      {error && (
        <div className="bg-alert/10 text-alert mt-5 flex items-start gap-2 rounded-md p-3 text-xs">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="border-outline/50 mt-6 flex items-center justify-end gap-2 border-t pt-5">
        <Button asChild variant="ghost">
          <Link href={cancelHref}>Cancel</Link>
        </Button>
        <Button type="submit" disabled={submitting} className="btn-siba-primary border-0">
          {submitting ? "Creating…" : "Create organization"}
        </Button>
      </div>
    </form>
  )
}
