"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, Bot, CheckCircle2, KeyRound, Loader2, Save } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { SectionHeader } from "@/components/section-header"
import { useNotifications } from "@/config/hooks/notification.hooks"
import {
  AI_PROVIDERS,
  fetchAiSettings,
  saveAiSettings,
  type AiSettings,
} from "@/lib/ai-settings"

/**
 * The assistant's model and credential.
 *
 * Replaces an environment variable: the key used to be baked into the portal's
 * `.env`, so rotating it meant a redeployment and nobody outside the build could
 * see whether one was even set.
 *
 * THE KEY IS WRITE-ONLY HERE, and that shapes the whole screen. The service never
 * returns it to a browser, so this form cannot show it and cannot send it back
 * unchanged. Two consequences a reader should not have to discover:
 *   · the key box starts EMPTY even when one is stored — that is not a bug, and
 *     the status line above it says what is installed.
 *   · leaving it empty on save keeps the stored key. Removing one is a separate,
 *     deliberate action, because "I only wanted to change the model" must never
 *     take the assistant down.
 */
export default function AiConfigurationPage() {
  const notifications = useNotifications()

  /** undefined = loading, null = denied or unreachable. */
  const [settings, setSettings] = useState<AiSettings | null | undefined>(undefined)
  const [provider, setProvider] = useState("google")
  const [model, setModel] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [maxTokens, setMaxTokens] = useState(900)
  const [isEnabled, setIsEnabled] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const data = await fetchAiSettings()
      if (cancelled) return
      setSettings(data)
      if (data) {
        setProvider(data.provider || "google")
        setModel(data.model ?? "")
        setMaxTokens(data.maxTokens || 900)
        setIsEnabled(data.isEnabled)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const chosen = AI_PROVIDERS.find((p) => p.id === provider) ?? AI_PROVIDERS[0]

  const save = async (clearApiKey = false) => {
    setSaving(true)
    const res = await saveAiSettings({
      provider,
      model: model.trim(),
      apiKey: clearApiKey ? "" : apiKey.trim(),
      clearApiKey,
      maxTokens,
      isEnabled,
    })
    setSaving(false)

    if (!res.ok) {
      notifications.error(res.message)
      return
    }
    notifications.success(clearApiKey ? "Key removed." : "Saved.")
    // Clear the box on success: leaving a secret sitting in a form field after
    // it has been stored is one shoulder-surf away from pointless.
    setApiKey("")
    if (res.data) setSettings(res.data)
  }

  if (settings === undefined) {
    return (
      <>
        <SectionHeader title="AI assistant" subtitle="The model behind the in-app assistant" />
        <div className="mt-2 space-y-3">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      </>
    )
  }

  if (settings === null) {
    return (
      <>
        <SectionHeader title="AI assistant" subtitle="The model behind the in-app assistant" />
        <div className="border-outline/70 bg-surface-lowest mt-2 rounded-xl border p-10 text-center">
          <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid size-14 place-items-center rounded-md">
            <AlertTriangle className="size-6" />
          </div>
          <h3 className="font-display text-ink mb-2 text-lg font-medium">Couldn&apos;t load</h3>
          <p className="text-ink-muted mx-auto max-w-md text-sm">
            This screen is for platform administrators. If you are one, the subscription service
            may be unreachable — try again in a moment.
          </p>
        </div>
      </>
    )
  }

  return (
    <>
      <SectionHeader title="AI assistant" subtitle="The model behind the in-app assistant" />

      {/* ── What is installed right now ──────────────────────────────────── */}
      <div className="border-outline/60 bg-surface-lowest rounded-lg border p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="gradient-primary grid size-9 shrink-0 place-items-center rounded-md">
              <Bot className="size-5 text-white" />
            </span>
            <div>
              <h2 className="text-ink font-medium">
                {settings.hasApiKey ? "Configured" : "Not configured"}
              </h2>
              <p className="text-ink-muted mt-0.5 text-xs">
                {settings.hasApiKey ? (
                  <>
                    Key ending <span className="text-ink font-mono">…{settings.apiKeyHint}</span> ·{" "}
                    {settings.provider} · {settings.model || "provider default"}
                  </>
                ) : (
                  "The assistant is unavailable to everyone until a key is saved."
                )}
              </p>
              {settings.updatedAt && (
                <p className="text-ink-muted mt-1 text-xs">
                  Last changed {new Date(settings.updatedAt).toLocaleString()}
                  {settings.updatedBy ? ` by ${settings.updatedBy}` : ""}
                </p>
              )}
            </div>
          </div>

          <span
            className={cn(
              "shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold",
              settings.hasApiKey && settings.isEnabled
                ? "border-success/30 bg-success/10 text-success"
                : "border-outline/60 bg-surface-high text-ink-muted",
            )}
          >
            {settings.hasApiKey && settings.isEnabled ? "Live" : "Off"}
          </span>
        </div>
      </div>

      {/* ── The form ─────────────────────────────────────────────────────── */}
      <div className="border-outline/60 bg-surface-lowest mt-3 space-y-6 rounded-lg border p-5">
        <Field
          label="Provider"
          hint="Which vendor's API the assistant calls. Changing this needs that vendor's key."
        >
          <div className="flex flex-wrap gap-2">
            {AI_PROVIDERS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProvider(p.id)}
                className={cn(
                  "rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-200",
                  provider === p.id
                    ? "border-primary/50 bg-primary/12 text-ink"
                    : "border-outline/60 text-ink-muted hover:border-outline hover:text-ink",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </Field>

        <Field
          label="Model"
          hint={`Leave blank to use the portal's default for this provider (${chosen.defaultModel}). Blank is the safer choice — when a vendor retires a model, the default moves with a portal release instead of needing this edited.`}
        >
          <Input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder={chosen.defaultModel}
            className="max-w-md font-mono text-sm"
          />
        </Field>

        <Field
          label="API key"
          hint={
            settings.hasApiKey
              ? "A key is stored. Leave this empty to keep it — paste a new one only to replace it."
              : "Paste the key from your provider's console. It is encrypted before it is stored and is never shown again."
          }
        >
          <div className="flex max-w-md items-center gap-2">
            <div className="relative flex-1">
              <KeyRound className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              {/* type=password: this is a live credential, and the screen it is
                  typed on is one an operator may well be sharing. */}
              <Input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={settings.hasApiKey ? "•••••••• (unchanged)" : "Paste key"}
                autoComplete="off"
                className="pl-9 font-mono text-sm"
              />
            </div>
            {settings.hasApiKey && (
              <Button
                variant="outline"
                onClick={() => void save(true)}
                disabled={saving}
                title="Remove the stored key. The assistant stops for everyone."
              >
                Remove
              </Button>
            )}
          </div>
        </Field>

        <Field label="Reply length" hint="Ceiling on tokens per answer. 900 suits the side panel.">
          <Input
            type="number"
            min={64}
            max={4000}
            value={maxTokens}
            onChange={(e) => setMaxTokens(Number(e.target.value) || 900)}
            className="max-w-[10rem] text-sm"
          />
        </Field>

        <Field
          label="Enabled"
          hint="Turns the assistant off for everyone without discarding the key — so it can be stopped during an incident and restarted without hunting for the credential."
        >
          <div className="flex items-center gap-3">
            <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
            <span className="text-ink-muted text-sm">
              {isEnabled ? "Assistant is available" : "Assistant is switched off"}
            </span>
          </div>
        </Field>

        <div className="border-outline/50 flex items-center gap-3 border-t pt-5">
          <Button onClick={() => void save(false)} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save
          </Button>
          {!settings.hasApiKey && !apiKey.trim() && (
            <span className="text-ink-muted flex items-center gap-1.5 text-xs">
              <AlertTriangle className="size-3.5" />
              Saving without a key leaves the assistant unavailable.
            </span>
          )}
          {settings.hasApiKey && (
            <span className="text-ink-muted flex items-center gap-1.5 text-xs">
              <CheckCircle2 className="text-success size-3.5" />
              Changes reach the assistant within a minute.
            </span>
          )}
        </div>
      </div>

      <p className="text-ink-muted mt-3 text-xs leading-relaxed">
        The key is encrypted before storage and is never sent to a browser — not even this one.
        The assistant runs server-side, so it is never exposed to the people using it.
      </p>
    </>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="text-ink block text-sm font-medium">{label}</label>
      <p className="text-ink-muted mt-0.5 mb-2.5 max-w-2xl text-xs leading-relaxed">{hint}</p>
      {children}
    </div>
  )
}
