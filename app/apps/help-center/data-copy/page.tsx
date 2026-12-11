import type { Metadata } from "next"
import { DataCopyDoc } from "@/components/legal/data-copy-doc"

/** In-shell copy — see the note on /apps/privacy-policy. */
export const metadata: Metadata = {
  title: "Get a copy of your data — Siba Apps",
  robots: { index: false, follow: false },
}

export default function AppsDataCopyPage() {
  return <DataCopyDoc base="/apps" embedded />
}
