import React from "react"
import { AppsSidebar } from "@/components/apps-sidebar"
import { SiteHeader } from "@/components/site-header"
import { AnnouncementBanner } from "@/components/announcement-banner"
import { OrgContextBootstrap } from "@/components/org-context-bootstrap"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

export default function AppsLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 70)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppsSidebar />
      <SidebarInset className="flex h-screen flex-col overflow-hidden">
        <SiteHeader />

        {/* Scrollable content area. Full-width with consistent horizontal
            padding; content is NOT centered in a narrow column.

            Legal acceptance is no longer an interstitial gate here — it's a
            required checkbox at the foot of the signup / registration forms,
            recorded server-side at the user's first sign-in. */}
        <div className="content-surface flex-1 overflow-y-auto">
          <div className="@container/main relative flex min-h-full w-full flex-1 flex-col px-5 pt-5 pb-12 md:px-8">
            <OrgContextBootstrap />
            <AnnouncementBanner />
            {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
