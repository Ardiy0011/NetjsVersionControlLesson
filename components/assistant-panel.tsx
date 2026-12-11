"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { ArrowUp, Bot, Loader2, RotateCcw, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { ROUTES } from "@/services/service"

/**
 * The in-app assistant.
 *
 * Answers questions about the portal from a curated reference (lib/ai/knowledge)
 * — it does not act on anyone's behalf and cannot see their account. Both limits
 * are stated in the empty state rather than discovered, because an assistant
 * that silently can't do the thing you asked wastes more time than one that says
 * so up front.
 *
 * A rounded panel anchored to the lower-right corner, not a full-height sheet:
 * it sits BESIDE the page you are asking about without covering the column you
 * are reading, so an answer and the thing it refers to stay on screen together.
 * A full-height sheet made the portal disappear behind the assistant, which is
 * the wrong emphasis for something that only ever explains the portal.
 *
 * The purple frame is deliberate and is used nowhere else in the shell: it is
 * the one surface here that is not the product talking, and the ring says so
 * before you read a word. See `.assistant-frame` in globals.css.
 */

type Message = {
  role: "user" | "assistant"
  content: string
  /** Set on an assistant turn that failed — rendered as a notice, not an answer. */
  error?: boolean
}

const STARTERS = [
  "How do I invite someone to my organization?",
  "Why can't I open one of my apps?",
  "How do I change my subscription plan?",
  "Where do I turn on two-factor authentication?",
]

export function AssistantPanel() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)

  const scroller = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Pin to the newest turn. `busy` is in the deps so the thinking row scrolls
  // into view too — otherwise sending a message looks like nothing happened.
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })
  }, [messages, busy])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 80)
  }, [open])

  const send = useCallback(
    async (text: string) => {
      const question = text.trim()
      if (!question || busy) return

      const next: Message[] = [...messages, { role: "user", content: question }]
      setMessages(next)
      setDraft("")
      setBusy(true)

      try {
        const res = await fetch(ROUTES.assistantChat, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Send the transcript WITHOUT the error turns: they are notices to the
          // reader, not things the assistant said, and replaying them as its own
          // words teaches it to apologise for failures it never had.
          body: JSON.stringify({
            messages: next
              .filter((m) => !m.error)
              .map((m) => ({ role: m.role, content: m.content })),
          }),
        })
        const json = await res.json().catch(() => null)

        setMessages((prev) => [
          ...prev,
          json?.state && json.data?.reply
            ? { role: "assistant", content: json.data.reply }
            : {
                role: "assistant",
                content: json?.message ?? "The assistant is unavailable right now.",
                error: true,
              },
        ])
      } catch {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: "Couldn't reach the assistant. Check your connection.", error: true },
        ])
      } finally {
        setBusy(false)
        setTimeout(() => inputRef.current?.focus(), 40)
      }
    },
    [messages, busy],
  )

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ask the assistant"
        title="Ask the assistant"
        className="text-ink-muted hover:bg-surface-high/70 grid size-9 place-items-center rounded-md transition-colors duration-200 hover:text-[var(--assistant-edge)]"
      >
        <Bot className="size-5" />
      </button>

      {/* `modal={false}` follows from the panel no longer covering the page. A
          modal Radix dialog makes the rest of the document inert AND locks body
          scroll — which is right for a full-height sheet and wrong for a corner
          panel, where the whole point is to keep reading the page you are asking
          about. Non-modal also means no focus trap, so Tab still walks out of
          the panel. Click-outside still closes it: DismissableLayer handles that
          without needing an overlay, which is why there is no longer one. */}
      <DialogPrimitive.Root open={open} onOpenChange={setOpen} modal={false}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            /* `assistant-pop` is the entrance: it travels up-and-left out of the
               corner it is pinned to, overshoots, then settles. Radix's own
               slide/zoom utilities are omitted here because they would compose
               with the keyframes and cancel the overshoot. */
            className="assistant-frame assistant-pop fixed right-4 bottom-4 z-50 flex max-h-[min(34rem,calc(100dvh-6rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl sm:right-6 sm:bottom-6 sm:w-[26rem]"
          >
            {/* ── Header ─────────────────────────────────────────────────── */}
            <div className="assistant-frame-header flex items-center gap-3 px-4 py-3">
              <span
                className="grid size-8 shrink-0 place-items-center rounded-lg"
                style={{ backgroundColor: "var(--assistant-edge)" }}
              >
                <Bot className="size-4 text-white" />
              </span>
              <div className="min-w-0 flex-1">
                <DialogPrimitive.Title className="text-ink text-sm font-semibold">
                  Assistant
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-ink-muted truncate text-xs">
                  Answers about SibaApps
                </DialogPrimitive.Description>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  aria-label="Start over"
                  title="Start over"
                  className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-8 place-items-center rounded-md transition-colors duration-200"
                >
                  <RotateCcw className="size-4" />
                </button>
              )}
              <DialogPrimitive.Close
                aria-label="Close"
                className="text-ink-muted hover:text-ink hover:bg-surface-high grid size-8 place-items-center rounded-md transition-colors duration-200"
              >
                <X className="size-4" />
              </DialogPrimitive.Close>
            </div>

            {/* ── Transcript ─────────────────────────────────────────────── */}
            <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {messages.length === 0 ? (
                <Empty onPick={send} />
              ) : (
                messages.map((m, i) => <Bubble key={i} message={m} />)
              )}

              {busy && (
                <div className="text-ink-muted flex items-center gap-2 text-sm">
                  <Loader2 className="size-4 animate-spin" />
                  Thinking…
                </div>
              )}
            </div>

            {/* ── Composer ───────────────────────────────────────────────── */}
            <div className="border-outline/50 border-t px-3 py-3">
              <div className="border-outline/70 bg-surface-low focus-within:border-primary/60 flex items-end gap-2 rounded-lg border px-3 py-2 transition-colors duration-200">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    // Enter sends; Shift+Enter breaks the line. Standard for a
                    // chat composer, and the reason this is a textarea at all.
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      void send(draft)
                    }
                  }}
                  placeholder="Ask about billing, members, apps…"
                  className="text-ink placeholder:text-ink-muted max-h-32 min-h-6 flex-1 resize-none bg-transparent text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => void send(draft)}
                  disabled={!draft.trim() || busy}
                  aria-label="Send"
                  className="gradient-primary grid size-7 shrink-0 place-items-center rounded-md text-white transition-opacity duration-200 disabled:opacity-30"
                >
                  <ArrowUp className="size-4" />
                </button>
              </div>
              <p className="text-ink-muted mt-2 text-[11px] leading-relaxed">
                Answers come from Siba&apos;s help material and can be wrong — check anything
                that matters before acting on it.
              </p>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  )
}

function Empty({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="animate-fade-in">
      <p className="text-ink text-sm leading-relaxed">
        Ask me how something in SibaApps works — billing, subscriptions, members, opening your
        applications, or your account.
      </p>
      <p className="text-ink-muted mt-2 text-xs leading-relaxed">
        I can explain and point you to the right page, but I can&apos;t change anything for you,
        and I can&apos;t see your account.
      </p>

      <div className="mt-5 space-y-2">
        {STARTERS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="border-outline/60 hover:border-primary/40 hover:bg-surface-high/50 text-ink block w-full rounded-md border px-3 py-2.5 text-left text-sm transition-colors duration-200"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

function Bubble({ message }: { message: Message }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="bg-primary/12 text-ink max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
          {message.content}
        </p>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "max-w-[92%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed",
        message.error
          ? "border-warning/30 bg-warning/10 text-ink border"
          : "bg-surface-high/60 text-ink",
      )}
    >
      <RichText text={message.content} />
    </div>
  )
}

/**
 * The assistant is told to write in-app links as bare paths in brackets —
 * `[/apps/invoices]`. This turns those into real links and leaves everything
 * else as plain text.
 *
 * Deliberately not a markdown renderer. A full one would let model output
 * inject arbitrary anchors, images and HTML into the shell; this recognises one
 * pattern, and every href it produces is a same-origin path matched by the
 * regex — there is no way to express an external URL through it.
 */
const LINK = /\[(\/[a-z0-9\-/]*)\]/gi

function RichText({ text }: { text: string }) {
  const parts: React.ReactNode[] = []
  let cursor = 0

  for (const match of text.matchAll(LINK)) {
    const at = match.index ?? 0
    if (at > cursor) parts.push(text.slice(cursor, at))
    parts.push(
      <Link
        key={`${at}-${match[1]}`}
        href={match[1]}
        className="text-link font-medium underline underline-offset-2"
      >
        {match[1]}
      </Link>,
    )
    cursor = at + match[0].length
  }
  if (cursor < text.length) parts.push(text.slice(cursor))

  return <span className="whitespace-pre-wrap">{parts}</span>
}
