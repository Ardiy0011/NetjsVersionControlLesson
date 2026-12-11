import type { Metadata } from "next"
import { HelpCenterDoc } from "@/components/legal/help-center-doc"

export const metadata: Metadata = {
  title: "Help Center — Siba Apps",
  description: "Guides and support for the Siba Apps platform.",
}

/** The public, signed-out copy. The in-shell twin is /apps/help-center. */
export default function HelpCenterPage() {
  return <HelpCenterDoc />
}
