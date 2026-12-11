import { Skeleton } from "@/components/ui/skeleton"

/**
 * Page skeletons — each one mirrors the real outline of its page so the layout
 * doesn't shift when data lands. Prefer these over a centred spinner.
 */

/** A square app-card placeholder — media band on top, then title/copy/footer. */
export function AppCardSkeleton() {
  return (
    <div className="p-2">
      <div className="border-outline/60 bg-surface-lowest flex aspect-square flex-col overflow-hidden rounded-md border">
        <Skeleton className="basis-[46%] rounded-none" />
        <div className="flex flex-1 flex-col p-3.5">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="mt-2 h-3 w-full" />
          <Skeleton className="mt-1.5 h-3 w-4/5" />
          <div className="mt-auto flex items-center justify-between">
            <Skeleton className="h-4 w-16 rounded-md" />
            <Skeleton className="size-4 rounded" />
          </div>
        </div>
      </div>
    </div>
  )
}

/** A responsive grid of square card skeletons. */
export function CardGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <AppCardSkeleton key={i} />
      ))}
    </div>
  )
}

/** Mirrors the /apps content: card grid → settings strip. */
export function AppsContentSkeleton() {
  return (
    <div className="animate-fade-in">
      <CardGridSkeleton count={10} />

      {/* Application Settings strip */}
      <div className="glass-card mt-10 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="size-11 shrink-0 rounded-md" />
            <div>
              <Skeleton className="h-4 w-44" />
              <Skeleton className="mt-2 h-3 w-64" />
            </div>
          </div>
          <Skeleton className="h-9 w-36 rounded-md" />
        </div>
      </div>
    </div>
  )
}

/** Mirrors the /apps/store content: card grid. */
export function StoreContentSkeleton() {
  return (
    <div className="animate-fade-in">
      <CardGridSkeleton count={10} />
    </div>
  )
}

/** Mirrors a table/list page (invoices): header row + repeating rows. */
export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="glass-card animate-fade-in overflow-hidden">
      {/* header row */}
      <div className="border-outline/60 flex items-center gap-4 border-b px-5 py-3">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
      {/* body rows — separated by whitespace, no hard dividers */}
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-5 py-4">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className={c === 0 ? "h-4 flex-1" : "h-3 flex-1"} />
          ))}
        </div>
      ))}
    </div>
  )
}

/** Mirrors a form page (request/settings): stacked field groups + actions. */
export function FormSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <div className="glass-card animate-fade-in max-w-2xl p-6">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="mb-5">
          <Skeleton className="mb-2 h-3 w-28" />
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
      ))}
      <div className="flex justify-end gap-2">
        <Skeleton className="h-9 w-24 rounded-md" />
        <Skeleton className="h-9 w-32 rounded-md" />
      </div>
    </div>
  )
}
