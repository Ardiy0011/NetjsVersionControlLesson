import Link from "next/link"
import { FileDown } from "lucide-react"

// Parked, not deleted — see the commented-out <BackButton/> below.
// import { BackButton } from "@/components/back-button"
import { LEGAL_META } from "@/lib/legal"

const STEPS: { title: string; body: React.ReactNode }[] = [
  {
    title: "Send the request from your account email",
    body: (
      <>
        Email{" "}
        <a
          href={`mailto:${LEGAL_META.supportEmail}?subject=Data%20export%20request`}
          className="text-link font-medium hover:underline"
        >
          {LEGAL_META.supportEmail}
        </a>{" "}
        with the subject <span className="text-ink font-medium">“Data export request”</span>, from
        the same email address you sign in with — that&apos;s how we verify it&apos;s really you.
        Include your username if it differs from the email.
      </>
    ),
  },
  {
    title: "We verify and assemble the export",
    body: (
      <>
        Support confirms the request against your account and compiles your data: profile
        details, organization memberships and roles, subscription history and invoices.
        Organization-owned business data belongs to the organization and is only included where
        you are its owner.
      </>
    ),
  },
  {
    title: "Receive your copy within 7 days",
    body: (
      <>
        You receive a machine-readable archive (JSON/CSV) at your account email, normally within
        7 days. If you&apos;re inside a deletion window, the window pauses until the export is
        delivered — you never lose data because an export was still in flight.
      </>
    ),
  },
  {
    title: "Then continue, if you still wish to",
    body: (
      <>
        With your copy in hand, return to{" "}
        <Link href="/apps/account" className="text-link font-medium hover:underline">
          My account
        </Link>{" "}
        to proceed. Accounts attached to an organization are deleted after the 30-day
        Terms-of-Service window; all others immediately.
      </>
    ),
  },
]

/**
 * The pre-deletion data-export flow — one copy, two hosts.
 *
 * Deliberately NOT surfaced on the main Help Center page: users reach it
 * contextually from the account-deletion dialog or the Terms of Service, exactly
 * when it's relevant. Kept out of search indexes for the same reason.
 */
export function DataCopyDoc({ base = "", embedded = false }: { base?: string; embedded?: boolean }) {
  const body = (
    <main className={embedded ? "max-w-[1120px]" : "mx-auto max-w-[1120px] px-6 pt-8 pb-20"}>
      <div className="border-outline/60 mb-8 border-b pb-6">
        {/* My account is the only place this page is reached from deliberately,
            so it is the fallback when there is no history to go back to. */}
        {/* <BackButton fallbackHref="/apps/account" className="mb-4" /> */}
        <h1 className="font-display text-ink text-3xl font-semibold tracking-tight">
          Get a copy of your data
        </h1>
        <p className="text-ink-muted mt-2 max-w-3xl text-sm leading-relaxed">
          Before an account is deleted you can request an export of the personal data we hold —
          your profile, organization memberships, subscriptions and invoices. Request it{" "}
          <span className="text-ink font-medium">before</span> confirming a deletion; once the
          deletion completes we can no longer produce it.
        </p>
        <hr className="gold-rule mt-5 w-24" />
      </div>

      <ol className="space-y-5">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span className="gradient-primary grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white">
              {i + 1}
            </span>
            <div className="min-w-0">
              <h2 className="text-ink text-sm font-semibold">{step.title}</h2>
              <p className="text-ink-muted mt-1 text-sm leading-relaxed">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <a
        href={`mailto:${LEGAL_META.supportEmail}?subject=Data%20export%20request&body=Please%20send%20me%20a%20copy%20of%20my%20personal%20data.%0A%0AUsername%3A%20`}
        className="btn-siba-primary mt-8 inline-flex h-9 items-center rounded-md px-4 text-sm font-medium"
      >
        <FileDown className="mr-1.5 size-4" />
        Start a data export request
      </a>

      <footer className="border-outline/60 text-ink-muted mt-12 flex items-center justify-center gap-3 border-t pt-6 text-sm">
        <Link href={`${base}/terms-of-service`} className="hover:text-link transition-colors duration-200">
          Terms of Service
        </Link>
        <span aria-hidden>·</span>
        <Link href={`${base}/privacy-policy`} className="hover:text-link transition-colors duration-200">
          Privacy Policy
        </Link>
      </footer>
    </main>
  )

  if (embedded) return body

  return (
    <div className="app-textured min-h-screen">
      <header className="glass sticky top-0 z-10 w-full px-6 py-4">
        <div className="mx-auto flex max-w-[1120px] items-center">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="font-display text-ink text-base font-semibold tracking-tight">
              Siba<span className="text-link">Apps</span>
            </span>
          </Link>
        </div>
      </header>
      {body}
    </div>
  )
}
