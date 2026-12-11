import Link from "next/link"
import { Mail, Package, Receipt, Users, KeyRound } from "lucide-react"

// Parked, not deleted — see the commented-out <BackButton/> below.
// import { BackButton } from "@/components/back-button"
import { LEGAL_META } from "@/lib/legal"

const TOPICS = [
  {
    icon: Package,
    title: "Getting an application",
    body: "Browse what's available to your organization in the App Store. If something you need isn't listed, submit a request and an administrator will review it.",
    href: "/apps/store",
    cta: "Open the App Store",
  },
  {
    icon: Receipt,
    title: "Invoices and payments",
    body: "Every subscription generates an invoice. Paid subscriptions activate once payment is recorded and approved by an administrator.",
    href: "/apps/invoices",
    cta: "View my invoices",
  },
  {
    icon: Users,
    title: "Organizations",
    body: "Your account lives inside an organization — either your personal workspace or a company. You can belong to several and switch between them.",
    href: "/org-select",
    cta: "Switch organization",
  },
  {
    icon: KeyRound,
    title: "Account and security",
    body: "Keep your credentials private. If you think someone else has accessed your account, change your password and contact support immediately.",
    href: "/apps/settings",
    cta: "Application settings",
  },
]

/**
 * The Help Center — one copy, two hosts.
 *
 * `app/help-center` renders it standalone (reachable signed-out); the /apps
 * copy renders it in the shell's content area, where the sidebar and app bar
 * already supply the chrome. `base` keeps the legal cross-references on
 * whichever side the reader came in on — the topic links always point into the
 * app, since that's where those pages live either way.
 */
export function HelpCenterDoc({ base = "", embedded = false }: { base?: string; embedded?: boolean }) {
  const body = (
    <main className={embedded ? "max-w-[1120px]" : "mx-auto max-w-[1120px] px-6 pt-8 pb-20"}>
      <div className="border-outline/60 mb-8 border-b pb-6">
        {/* <BackButton fallbackHref={base || "/"} className="mb-4" /> */}
        <h1 className="font-display text-ink text-3xl font-semibold tracking-tight">Help Center</h1>
        <p className="text-ink-muted mt-2 text-sm">
          Short answers to the things people ask most.
        </p>
        <hr className="gold-rule mt-5 w-24" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {TOPICS.map((t) => (
          <div key={t.title} className="glass-card flex flex-col justify-between p-5">
            <div>
              <div className="bg-surface-high text-link mb-3 grid size-10 place-items-center rounded-md">
                <t.icon className="size-5" />
              </div>
              <h2 className="text-ink mb-1.5 text-sm font-semibold">{t.title}</h2>
              <p className="text-ink-muted mb-4 text-sm leading-relaxed">{t.body}</p>
            </div>
            <Link href={t.href} className="text-link text-sm font-medium hover:underline">
              {t.cta} →
            </Link>
          </div>
        ))}
      </div>

      {/* The data-export flow deliberately does NOT headline here — it lives
          at help-center/data-copy and is surfaced contextually (deletion
          dialog, Terms of Service), not as a standing reason to worry. */}

      <div className="glass-card mt-10 flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="bg-surface-high text-link mt-0.5 grid size-10 shrink-0 place-items-center rounded-md">
            <Mail className="size-5" />
          </span>
          <div>
            <h2 className="text-ink text-sm font-semibold">Still stuck?</h2>
            <p className="text-ink-muted text-sm">
              Email our support team and we&apos;ll get back to you.
            </p>
          </div>
        </div>
        <a
          href={`mailto:${LEGAL_META.supportEmail}`}
          className="btn-siba-primary inline-flex h-9 shrink-0 items-center rounded-md px-4 text-sm font-medium"
        >
          Contact support
        </a>
      </div>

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
