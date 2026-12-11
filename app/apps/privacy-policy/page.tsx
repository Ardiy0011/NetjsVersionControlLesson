import type { Metadata } from "next"
import { PrivacyPolicyDoc } from "@/components/legal/privacy-policy-doc"

/**
 * In-shell copy — same document as /privacy-policy, rendered in the content area
 * beside the sidebar rather than as a page of its own, which is what everything
 * else reached from the app bar does (/apps/account, /apps/settings).
 *
 * noindex: /privacy-policy is the canonical, crawlable one; this route is behind
 * the session gate anyway (see PROTECTED in middleware.ts).
 */
export const metadata: Metadata = {
  title: "Privacy Policy — Siba Apps",
  robots: { index: false, follow: false },
}

export default function AppsPrivacyPolicyPage() {
  return <PrivacyPolicyDoc base="/apps" embedded />
}
