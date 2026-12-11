"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowLeft, Bell, Check, ChevronRight, Grid, MousePointerClick, Shield } from "lucide-react"
import { storage } from "@sibaui/core"

import { AppearanceSettings } from "@/components/appearance-settings"
import { SectionHeader } from "@/components/section-header"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const PREFS_KEY = "app-prefs"

type Prefs = {
  notifyRenewals: boolean
  notifyInvoices: boolean
  notifyNewApps: boolean
  defaultView: "all" | "renewals"
  openInNewTab: boolean
}

const DEFAULTS: Prefs = {
  notifyRenewals: true,
  notifyInvoices: true,
  notifyNewApps: false,
  defaultView: "all",
  openInNewTab: false,
}

/** Flat toggle row — tonal, no shadow, generous hit area. */
function ToggleRow({
  icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: React.ReactNode
  title: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="hover:bg-surface-high/60 flex w-full items-center justify-between gap-4 rounded-md px-3 py-3 text-left transition-colors duration-200"
    >
      <span className="flex items-start gap-3">
        <span className="bg-surface-high text-link mt-0.5 grid size-8 shrink-0 place-items-center rounded-md">
          {icon}
        </span>
        <span>
          <span className="text-ink block text-sm font-medium">{title}</span>
          <span className="text-ink-muted block text-xs">{description}</span>
        </span>
      </span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
          checked ? "gradient-primary" : "bg-surface-high"
        }`}
      >
        <span
          className={`inline-block size-4 rounded-full bg-white transition-transform duration-200 ${
            checked ? "translate-x-[18px]" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  )
}

export default function AppSettingsPage() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const stored = storage.getJsonSession(PREFS_KEY) as Prefs | undefined
    if (stored && typeof stored === "object") setPrefs({ ...DEFAULTS, ...stored })
  }, [])

  const update = <K extends keyof Prefs>(k: K, v: Prefs[K]) => {
    const next = { ...prefs, [k]: v }
    setPrefs(next)
    storage.setJsonSession(PREFS_KEY, next)
    setSaved(true)
    setTimeout(() => setSaved(false), 1600)
  }

  return (
    <main className="flex-1">
      <div className="max-w-3xl">
        <SectionHeader
          title="Application settings"
          subtitle="Notifications, defaults, and permissions for your apps"
          actions={
            <div className="flex items-center gap-3">
              {saved && (
                <span className="text-success animate-fade-in flex items-center gap-1.5 text-xs">
                  <Check className="size-3.5" />
                  Saved
                </span>
              )}
              <Button asChild variant="outline" className="flex items-center gap-2">
                <Link href="/apps">
                  <ArrowLeft className="size-4" />
                  Back
                </Link>
              </Button>
            </div>
          }
        />

        {/* Notifications */}
        <section className="glass-card mb-5 p-5">
          <h2 className="text-ink mb-1 text-sm font-semibold">Notifications</h2>
          <p className="text-ink-muted mb-3 text-xs">When should we get in touch?</p>
          <div className="space-y-1">
            <ToggleRow
              icon={<Bell className="size-4" />}
              title="Renewal reminders"
              description="Tell me before a subscription expires"
              checked={prefs.notifyRenewals}
              onChange={(v) => update("notifyRenewals", v)}
            />
            <ToggleRow
              icon={<Bell className="size-4" />}
              title="Invoice alerts"
              description="New invoices and payment confirmations"
              checked={prefs.notifyInvoices}
              onChange={(v) => update("notifyInvoices", v)}
            />
            <ToggleRow
              icon={<Grid className="size-4" />}
              title="New apps in the store"
              description="When an app becomes available to your organization"
              checked={prefs.notifyNewApps}
              onChange={(v) => update("notifyNewApps", v)}
            />
          </div>
        </section>

        {/* Defaults */}
        <section className="glass-card mb-5 p-5">
          <h2 className="text-ink mb-1 text-sm font-semibold">Defaults</h2>
          <p className="text-ink-muted mb-4 text-xs">How My Apps behaves when you open it</p>
          <div className="mb-4 max-w-xs">
            <Label className="text-ink mb-2 block text-sm font-medium">Default tab</Label>
            <Select
              value={prefs.defaultView}
              onValueChange={(v) => update("defaultView", v as Prefs["defaultView"])}
            >
              <SelectTrigger className="border-outline bg-surface-lowest w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Apps</SelectItem>
                <SelectItem value="renewals">Renewals</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <ToggleRow
            icon={<Grid className="size-4" />}
            title="Open apps in a new tab"
            description="Keep the portal open when launching an app"
            checked={prefs.openInNewTab}
            onChange={(v) => update("openInNewTab", v)}
          />
        </section>

        {/* Appearance — theme, custom surface colours, sidebar collapse. Its own
            component because it carries live state and writes to <html>; this
            page is otherwise a plain preferences form. */}
        <AppearanceSettings />

        {/* Card style */}
        <section className="glass-card mb-5 p-5">
          <h2 className="text-ink mb-1 text-sm font-semibold">Card style</h2>
          <p className="text-ink-muted mb-3 text-xs">How your app cards look and feel</p>
          <Link
            href="/apps/settings/card-styles"
            className="hover:bg-surface-high/60 flex w-full items-center justify-between gap-4 rounded-md px-3 py-3 text-left transition-colors duration-200"
          >
            <span className="flex items-start gap-3">
              <span className="bg-surface-high text-link mt-0.5 grid size-8 shrink-0 place-items-center rounded-md">
                <MousePointerClick className="size-4" />
              </span>
              <span>
                <span className="text-ink block text-sm font-medium">Card style</span>
                <span className="text-ink-muted block text-xs">
                  Pick one of six hover interactions for My Apps and the App Store
                </span>
              </span>
            </span>
            <ChevronRight className="text-ink-muted size-4 shrink-0" />
          </Link>
        </section>

        {/* Permissions */}
        <section className="glass-card p-5">
          <h2 className="text-ink mb-1 text-sm font-semibold">Permissions</h2>
          <p className="text-ink-muted mb-3 text-xs">Who can do what in this organization</p>
          <div className="border-outline/50 flex items-center justify-between gap-4 rounded-md border border-dashed px-4 py-4">
            <div className="flex items-start gap-3">
              <span className="bg-surface-high text-ink-muted mt-0.5 grid size-8 shrink-0 place-items-center rounded-md">
                <Shield className="size-4" />
              </span>
              <div>
                <p className="text-ink text-sm font-medium">Managed by your administrator</p>
                <p className="text-ink-muted text-xs">
                  Roles and app access are configured at the organization level.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
