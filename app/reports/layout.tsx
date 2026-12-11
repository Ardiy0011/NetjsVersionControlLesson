import React from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { SidebarConfig, sideBarType } from "@/config/sidebar";

// Create reports-specific sidebar config
const reportsSidebarConfig: SidebarConfig = {
  user: {
    name: "Admin User",
    email: "admin@company.com",
    // No `avatar`: public/avatars/ does not exist — fall through to the
    // generated avatar instead of firing a request that 404s.
  },
  navMain: [
    {
      title: "Reports Dashboard",
      url: "/reports",
      icon: "file-text",
      isActive: true,
    },
    {
      title: "Standard Reports",
      url: "/reports/standard",
      icon: "clipboard",
    },
    {
      title: "Custom Reports",
      url: "/reports/custom",
      icon: "settings",
    },
    {
      title: "Scheduled Reports",
      url: "/reports/scheduled",
      icon: "calendar",
    },
    {
      title: "Analytics",
      url: "/reports/analytics",
      icon: "bar-chart",
    }
  ]
};

export default function ReportsLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant={sideBarType} config={reportsSidebarConfig} />
      <SidebarInset className="flex flex-col h-screen overflow-hidden">
        {/* Fixed Header */}
        <SiteHeader title="Reports & Export" />
        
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
  );
}
