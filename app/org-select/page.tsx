"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Building, Check, Loader2, LogOut, Plus, User } from "lucide-react"
import { user, storage } from "@sibaui/core"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { signOut } from "@/lib/session"
import {
  companyOrganizations,
  fetchMyOrganizations,
  personalWorkspace,
  switchOrganization,
  type MyOrganization,
} from "@/lib/organizations"
import { ROUTES, navPath } from "@/services/service"

interface UserInfo {
  id: string
  firstName?: string
  lastName?: string
  [key: string]: unknown
}

function OrgSelectPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null)
  const [orgs, setOrgs] = useState<MyOrganization[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [selecting, setSelecting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      // Gate on the REAL session (httpOnly cookie via the BFF), not on
      // sessionStorage: a fresh tab has an empty sessionStorage but may hold a
      // perfectly valid session — trusting storage here caused a login ↔
      // org-select bounce loop.
      try {
        const res = await fetch(ROUTES.session)
        const json = await res.json().catch(() => null)
        if (!json?.state) {
          router.push("/login")
          return
        }
        const info = user.getUser() as UserInfo | undefined
        setCurrentUser(info ?? { id: "", firstName: json.data?.userName ?? "" })
      } catch {
        router.push("/login")
        return
      }
      const list = await fetchMyOrganizations()
      setOrgs(list ?? [])
      setLoading(false)
    })()
  }, [router])

  /** Select an org: re-mint the token for it, then enter the app. */
  const select = async (org: MyOrganization) => {
    setSelecting(org.organizationId)
    setError(null)
    const err = await switchOrganization(org.organizationId)
    if (err) {
      setSelecting(null)
      setError(err)
      return
    }
    storage.setJsonSession("ouid", {
      organizationId: org.organizationId,
      organizationName: org.organizationName,
    })
    window.location.assign(navPath("/apps"))
  }

  // Only fully-registered organizations are listed. The auto-created
  // Personal/provisional workspace is never shown as an organization — it powers
  // the quieter "continue as an individual" path below instead.
  const companies = orgs ? companyOrganizations(orgs) : []
  const personal = orgs ? personalWorkspace(orgs) : null

  return (
    <div className="app-textured flex min-h-screen flex-col">
      <div className="flex flex-1 items-start justify-center p-8 pt-16 md:pt-24">
        <div className="w-full max-w-2xl">
          <div className="mb-8 text-center">
            <p className="text-ink-muted mb-3 text-sm">
              Welcome,{" "}
              <span className="text-ink font-medium">{currentUser?.firstName || "there"}</span>
            </p>
            <h1 className="font-display text-ink mb-3 text-3xl font-semibold">
              Select organization
            </h1>
            <hr className="gold-rule mx-auto mb-4 w-40" />
            <p className="text-ink-muted mx-auto max-w-md text-sm">
              Choose the organization you want to access
            </p>
          </div>

          {/* The "Working with a team?" nudge now lives INSIDE the app as the
              first-run announcement banner — this page is purely the picker for
              users who have registered organizations. */}

          {error && <div className="bg-alert/10 text-alert mb-4 rounded-md p-3 text-sm">{error}</div>}

          {loading ? (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="glass-card flex items-center justify-between p-5">
                  <div className="flex items-center gap-4">
                    <Skeleton className="size-11 rounded-md" />
                    <div>
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="mt-2 h-3 w-20" />
                    </div>
                  </div>
                  <Skeleton className="size-4 rounded-full" />
                </div>
              ))}
            </div>
          ) : companies.length > 0 ? (
            <div className="animate-fadeInUp space-y-3">
              {companies.map((org) => (
                <button
                  key={org.organizationId}
                  onClick={() => select(org)}
                  disabled={!!selecting}
                  className="glass-card card-hover-lift group flex w-full items-center justify-between p-5 text-left disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div className="flex items-center gap-4">
                    <div className="gradient-primary grid h-11 w-11 shrink-0 place-items-center rounded-md text-white">
                      <Building className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-ink flex items-center gap-2 font-medium">
                        {org.organizationName}
                        {org.isCurrent && (
                          <span className="text-success bg-success/10 rounded-md px-1.5 py-0.5 text-[10px] font-medium">
                            Current
                          </span>
                        )}
                      </h3>
                      <p className="text-ink-muted text-xs">Company workspace</p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    {selecting === org.organizationId ? (
                      <Loader2 className="text-link size-5 animate-spin" />
                    ) : (
                      <Check className="text-ink-muted group-hover:text-success size-5 transition-colors duration-200" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            /* No registered organizations — offer onboarding. The personal
               workspace is deliberately NOT listed here; individuals continue
               through the quiet link below instead. */
            <div className="glass-card p-10 text-center">
              <div className="bg-surface-high text-ink-muted mx-auto mb-4 grid h-14 w-14 place-items-center rounded-md">
                <Building className="h-6 w-6" />
              </div>
              <h3 className="font-display text-ink mb-2 text-lg font-medium">
                No organizations yet
              </h3>
              <p className="text-ink-muted mx-auto mb-6 max-w-sm text-sm">
                Register an organization to get started with Siba Apps.
              </p>
              <Button asChild className="btn-siba-primary border-0">
                <Link href="/org-select/register">
                  <Plus className="mr-1.5 size-4" />
                  Register organization
                </Link>
              </Button>
            </div>
          )}

          {/* Individual continuation — enters the app on the personal workspace
              without ever presenting it as an "organization". */}
          {!loading && personal && (
            <div className="animate-fadeInUp mt-6 text-center">
              <button
                onClick={() => select(personal)}
                disabled={!!selecting}
                className="text-ink-muted hover:text-link inline-flex items-center gap-2 text-sm transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {selecting === personal.organizationId ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <User className="size-4" />
                )}
                Continue as an individual
              </button>
            </div>
          )}
        </div>
      </div>

      <footer className="px-6 py-6">
        <div className="text-ink-muted mx-auto flex max-w-4xl items-center justify-center gap-3 text-xs">
          <button
            onClick={() => signOut()}
            className="hover:text-alert inline-flex items-center gap-1.5 transition-colors duration-200"
          >
            <LogOut className="size-3.5" />
            Sign out
          </button>
          <span aria-hidden>·</span>
          <span>&copy; {new Date().getFullYear()} Siba Apps</span>
        </div>
      </footer>
    </div>
  )
}

export default OrgSelectPage
