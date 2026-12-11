import type { Metadata } from "next"
import { HelpCenterDoc } from "@/components/legal/help-center-doc"

/** In-shell copy — see the note on /apps/privacy-policy. */
export const metadata: Metadata = {
  title: "Help Center — Siba Apps",
  robots: { index: false, follow: false },
}

export default function AppsHelpCenterPage() {
  return <HelpCenterDoc base="/apps" embedded />
}
