"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { CornerDownLeft, Loader2, Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { getIcon } from "@/utils/icons"
import { usePlatformAdmin } from "@/lib/platform-admin"
import { fetchStoreCards } from "@/lib/apps"
import {
  ADMIN_ENTRIES,
  PAGE_ENTRIES,
  appEntries,
  defaultEntries,
  searchEntries,
  type SearchEntry,
  type SearchGroup,
} from "@/lib/search-index"

/**
 * The app bar's search.
 *
 * REPLACES a dead control: the bar used to hold a `<button>` that looked like a
 * search field, carried a ⌘K hint, and did nothing at all — the comment on it
 * read "wiring to a command palette is TODO". People typed into it and waited.
 *
 * Deliberately built on the Radix dialog we already have rather than pulling in
 * `cmdk`: the whole behaviour here is a filtered list plus four key bindings,
 * and the ranking (lib/search-index) is the part with any judgement in it.
 *
 * Applications are loaded ONCE, the first time the palette opens, not on mount:
 * every page in the shell renders this bar, and a store request on every one of
 * them to populate a list nobody has asked for yet is a waste.
 */
export function CommandPalette() {
  const router = useRouter()
  const isAdmin = usePlatformAdmin()

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const [apps, setApps] = useState<SearchEntry[] | null>(null)
  const [loadingApps, setLoadingApps] = useState(false)

  const listRef = useRef<HTMLDivElement>(null)

  /* ── ⌘K / Ctrl+K ─────────────────────────────────────────────────────── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  /* ── Applications, fetched lazily and kept for the tab ───────────────── */
  useEffect(() => {
    if (!open || apps !== null || loadingApps) return
    setLoadingApps(true)
    void (async () => {
      const cards = await fetchStoreCards()
      // [] on failure, not null: null means "not tried yet", and retrying the
      // store on every keystroke of a failing request would be worse than
      // quietly searching pages only.
      setApps(appEntries(cards ?? []))
      setLoadingApps(false)
    })()
  }, [open, apps, loadingApps])

  /** Everything searchable, with the admin rows in only for admins. */
  const corpus = useMemo(
    () => [...PAGE_ENTRIES, ...(isAdmin ? ADMIN_ENTRIES : []), ...(apps ?? [])],
    [isAdmin, apps],
  )

  const results = useMemo(
    () => (query.trim() ? searchEntries(corpus, query).slice(0, 12) : defaultEntries(isAdmin)),
    [corpus, query, isAdmin],
  )

  // Any change to the list invalidates the highlight — without this, typing a
  // narrower query can leave the selection pointing past the end of the results
  // and Enter navigates nowhere.
  useEffect(() => setActive(0), [query, results.length])

  const go = useCallback(
    (entry: SearchEntry | undefined) => {
      if (!entry) return
      setOpen(false)
      setQuery("")
      router.push(entry.url)
    },
    [router],
  )

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((i) => (i + 1) % Math.max(results.length, 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((i) => (i - 1 + results.length) % Math.max(results.length, 1))
    } else if (e.key === "Enter") {
      e.preventDefault()
      go(results[active])
    }
  }

  // Keep the highlighted row on screen when it moves by keyboard.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" })
  }, [active])

  return (
    <>
      {/* The bar control. Still a button — it opens the palette rather than
          accepting text in place, so the results have room to breathe. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-outline/60 bg-surface-low text-ink-muted hover:border-outline hidden h-9 cursor-text items-center gap-2 rounded-md border px-3 text-sm transition-colors duration-200 sm:flex sm:w-72 md:w-96"
      >
        <Search className="size-4" />
        <span>Search apps, invoices…</span>
        <kbd className="text-ink-muted bg-ink/5 ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold">
          ⌘K
        </kbd>
      </button>

      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]" />
          <DialogPrimitive.Content
            // Pinned near the top rather than centred: the results grow
            // downwards, and a centred box jumps as they do.
            className="glass data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 border-outline/50 fixed top-[12vh] left-1/2 z-50 w-[92vw] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg border p-0 duration-200"
            onKeyDown={onKeyDown}
          >
            <DialogPrimitive.Title className="sr-only">Search</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Find a page or an application. Use the arrow keys to choose, Enter to open.
            </DialogPrimitive.Description>

            <div className="border-outline/40 flex items-center gap-3 border-b px-4">
              <Search className="text-ink-muted size-4 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages, applications, invoices…"
                className="text-ink placeholder:text-ink-muted h-12 w-full bg-transparent text-sm outline-none"
              />
              {loadingApps && <Loader2 className="text-ink-muted size-4 shrink-0 animate-spin" />}
            </div>

            <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="text-ink-muted px-3 py-8 text-center text-sm">
                  Nothing matches <span className="text-ink font-medium">{query}</span>.
                </p>
              ) : (
                <Results results={results} active={active} onHover={setActive} onPick={go} />
              )}
            </div>

            <div className="border-outline/40 text-ink-muted flex items-center gap-4 border-t px-4 py-2 text-[11px]">
              <Hint keys="↑↓">Move</Hint>
              <Hint keys="↵">Open</Hint>
              <Hint keys="esc">Close</Hint>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  )
}

function Hint({ keys, children }: { keys: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <kbd className="bg-ink/5 rounded px-1.5 py-0.5 font-semibold">{keys}</kbd>
      {children}
    </span>
  )
}

/** The rows, split under their group headings but numbered as one flat list. */
function Results({
  results,
  active,
  onHover,
  onPick,
}: {
  results: SearchEntry[]
  active: number
  onHover: (i: number) => void
  onPick: (entry: SearchEntry) => void
}) {
  // Flat index is what the keyboard walks; the headings are presentation only.
  // Grouping by re-filtering would renumber the rows and break that.
  let index = -1
  const seen = new Set<SearchGroup>()

  return (
    <>
      {results.map((entry) => {
        index += 1
        const i = index
        const firstOfGroup = !seen.has(entry.group)
        seen.add(entry.group)
        const Icon = getIcon(entry.icon) ?? getIcon("circle-dashed")

        return (
          <div key={entry.id}>
            {firstOfGroup && (
              <p className="text-ink-muted px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wide uppercase">
                {entry.group}
              </p>
            )}
            <button
              type="button"
              data-index={i}
              onMouseMove={() => onHover(i)}
              onClick={() => onPick(entry)}
              className={cn(
                "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors duration-150",
                i === active ? "bg-primary/12" : "hover:bg-surface-high/60",
              )}
            >
              {Icon && (
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    i === active ? "text-primary" : "text-ink-muted",
                  )}
                />
              )}
              <span className="min-w-0 flex-1">
                <span className="text-ink block truncate text-sm font-medium">{entry.title}</span>
                <span className="text-ink-muted block truncate text-xs">{entry.hint}</span>
              </span>
              {i === active && <CornerDownLeft className="text-ink-muted size-3.5 shrink-0" />}
            </button>
          </div>
        )
      })}
    </>
  )
}
