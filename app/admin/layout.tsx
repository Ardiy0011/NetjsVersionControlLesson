import type { Metadata } from "next";
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { adminSidebarConfig, sideBarType } from "@/config/sidebar"

export const metadata: Metadata = {
  title: "Siba Apps",
  description: "Administrative portal for managing users and system settings",
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant={sideBarType} config={adminSidebarConfig} />
      <SidebarInset className="flex flex-col h-screen overflow-hidden">
        {/* Fixed Header */}
        <SiteHeader title="System Administration" />
        
        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto">
          <div className="flex flex-1 flex-col min-h-full relative p-4">
            <div className="@container/main flex flex-1 flex-col gap-2 pb-16">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                {children}
              </div>
            </div>
          </div>
        </div>
        
        {/* Fixed Footer */}
        <SiteFooter />
      </SidebarInset>
    </SidebarProvider>
  )
}
