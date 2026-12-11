"use client"

import { useAtom } from "jotai"
import { useState } from "react"
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  confirmationDialogAtom,
  hideConfirmationAtom,
  type AlertTone,
} from "@/lib/confirmation-store"

const TONE: Record<AlertTone, { Icon: React.ElementType; chip: string }> = {
  info: { Icon: Info, chip: "bg-link/15 text-link" },
  success: { Icon: CheckCircle2, chip: "bg-success/15 text-success" },
  warning: { Icon: AlertTriangle, chip: "bg-warning/15 text-warning" },
  alert: { Icon: XCircle, chip: "bg-alert/15 text-alert" },
}

/**
 * The one Siba popup used for every confirm/alert app-wide — mirrors SibaLegal's
 * modal: a blurred ink scrim, a flat glass panel entering with `animate-pop`, a
 * tone-tinted icon chip, and right-aligned actions. `mode: "alert"` shows a
 * single acknowledge button; `"confirm"` shows cancel + a (optionally
 * destructive) action.
 */
export function GlobalConfirmationDialog() {
  const [state] = useAtom(confirmationDialogAtom)
  const [, hide] = useAtom(hideConfirmationAtom)
  const [loading, setLoading] = useState(false)

  if (!state.isOpen) return null

  const isAlert = state.mode === "alert"
  const tone: AlertTone =
    state.tone ?? (state.variant === "destructive" ? "alert" : isAlert ? "info" : "warning")
  const { Icon, chip } = TONE[tone]

  const confirm = async () => {
    setLoading(true)
    try {
      await state.onConfirm()
      hide()
    } catch (e) {
      console.error("Confirmation action failed:", e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-ink/40 animate-fade-in absolute inset-0 backdrop-blur-sm"
        onClick={() => !loading && hide()}
      />
      <div className="glass-card animate-pop relative z-10 w-full max-w-sm p-5">
        <div className="flex items-start gap-3">
          <span className={`grid size-10 shrink-0 place-items-center rounded-full ${chip}`}>
            <Icon size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="text-ink text-base font-semibold">{state.title ?? "Are you sure?"}</h3>
            <p className="text-ink-muted mt-1 text-sm leading-relaxed">{state.message}</p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          {!isAlert && (
            <Button variant="outline" onClick={() => hide()} disabled={loading}>
              {state.cancelText ?? "Cancel"}
            </Button>
          )}
          <Button
            onClick={isAlert ? () => hide() : confirm}
            disabled={loading}
            className={
              state.variant === "destructive"
                ? "bg-alert hover:bg-alert/90 border-0 text-white"
                : "btn-siba-primary border-0"
            }
          >
            {loading ? "Working…" : state.confirmText ?? (isAlert ? "Got it" : "Confirm")}
          </Button>
        </div>
      </div>
    </div>
  )
}
