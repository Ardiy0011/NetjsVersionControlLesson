import type { Metadata } from "next"
import { DataCopyDoc } from "@/components/legal/data-copy-doc"

/**
 * The pre-deletion data-export flow, public copy. Kept out of search indexes —
 * it is reached contextually, not browsed. The in-shell twin is
 * /apps/help-center/data-copy.
 */
export const metadata: Metadata = {
  title: "Get a copy of your data — Siba Apps",
  robots: { index: false, follow: false },
}

export default function DataCopyPage() {
  return <DataCopyDoc />
}
