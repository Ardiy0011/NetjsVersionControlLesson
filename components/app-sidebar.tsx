"use client"

import React from "react"
import Link from "next/link"
import { IconSearch, IconX } from "@tabler/icons-react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { Input } from "@/components/ui/input"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupContent,
} from "@/components/ui/sidebar"
import { defaultSidebarConfig, type SidebarConfig, type SidebarNavItem } from "@/config/sidebar"
import { useCollapseMode } from "@/lib/use-collapse-mode"

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  config?: SidebarConfig
}

export function AppSidebar({ config = defaultSidebarConfig, ...props }: AppSidebarProps) {
  const [searchQuery, setSearchQuery] = React.useState("")
  const collapseMode = useCollapseMode()

  // Recursive filter over the nav tree.
  const filterNavItems = React.useCallback(
    (items: SidebarNavItem[], query: string): SidebarNavItem[] => {
      if (!query.trim()) return items
      const filterRecursively = (item: SidebarNavItem): SidebarNavItem | null => {
        const titleMatch = item.title?.toLowerCase().includes(query.toLowerCase())
        let filteredSubItems: SidebarNavItem[] = []
        if (item.items) {
          filteredSubItems = item.items
            .map(filterRecursively)
            .filter((i): i is SidebarNavItem => i !== null)
        }
        if (titleMatch || filteredSubItems.length > 0) {
          return { ...item, items: filteredSubItems.length > 0 ? filteredSubItems : item.items }
        }
        return null
      }
      return items.map(filterRecursively).filter((i): i is SidebarNavItem => i !== null)
    },
    [],
  )

  const filteredNavMain = filterNavItems(config.navMain, searchQuery)
  const hasResults = filteredNavMain.length > 0

  return (
    <Sidebar
      /* Off-canvas (the rail leaves entirely) unless the user asked for the
         icon rail in Appearance settings.

         Read on the client, so the first render is always "offcanvas". That
         is not a flash: the rail renders EXPANDED on load, and this prop only
         decides what collapsing looks like, so nothing on screen depends on
         it until the user presses the trigger — long after hydration. */
      collapsible={collapseMode}
      {...props}
      // Remap the shadcn sidebar tokens onto the rail's own surface so the whole
      // rail (header, nav, footer) is one consistent flat surface — no shadow,
      // Ghost Border only. `--sidebar` is transparent because `.rail-surface` on
      // the container below is what paints the rail; the inner panel must let it
      // through rather than covering it with a second colour.
      style={
        {
          "--sidebar": "transparent",
          "--sidebar-foreground": "var(--ink)",
          "--sidebar-border": "var(--outline)",
          "--sidebar-accent": "var(--surface-high)",
          "--sidebar-accent-foreground": "var(--ink)",
          ...(props.style as React.CSSProperties),
        } as React.CSSProperties
      }
      // `.rail-surface` is the rail's material — see globals.css. Each theme
      // states its own version of that one class (Light and Slate keep the
      // diagonal wash, Radial Dark paints its banded ramp, Midnight and Daylight
      // go flat), and a user-set sidebar colour overrides all of them. It lands
      // on the sidebar CONTAINER; the inner panel stays transparent so the
      // material shows through the whole rail.
      className="rail-surface border-outline/70 text-ink border-r [&_[data-slot=sidebar-inner]]:bg-transparent"
    >
      {/* In `icon` collapse mode the rail is 3rem wide. shadcn collapses menu
          buttons for us, but the wordmark and the search box below are our own
          markup and have to be told: the "Apps" half of the wordmark and the
          whole search group are hidden, leaving the "Siba" mark as the rail's
          top cap. Everything here is a no-op in the default off-canvas mode,
          where `data-collapsible` is never "icon". */}
      <SidebarHeader className="border-outline/60 border-b group-data-[collapsible=icon]:px-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center justify-between">
              <SidebarMenuButton
                asChild
                className="hover:bg-surface-high !h-auto min-h-8 flex-1 transition-colors duration-200 data-[slot=sidebar-menu-button]:!p-1.5 [&>span:last-child]:!overflow-visible [&>span:last-child]:!text-clip [&>span:last-child]:!whitespace-normal"
              >
                {/* next/link, NOT a bare <a>: Next prepends the /sibaapps
                    basePath to Link and router navigation only. A raw anchor
                    ships the href verbatim, so "/apps" resolved to the parent
                    site's root in production. */}
                <Link href="/apps" className="group !flex !h-auto items-center gap-2">
                  <span className="font-display text-ink text-lg font-semibold tracking-tight">
                    Siba
                    {/* Only "Apps" runs the snake: it is the coloured half of the
                        wordmark, so the highlight has somewhere to travel. The
                        class paints via background-clip and settles back to the
                        normal --link colour when the run ends — see globals.css. */}
                    <span className="logo-snake group-data-[collapsible=icon]:hidden">Apps</span>
                  </span>
                </Link>
              </SidebarMenuButton>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* Search. Hidden in icon mode — a 3rem rail has no room for a field,
            and the command palette in the app bar is the same search. */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupContent>
            <div className="relative px-2 py-1">
              <IconSearch className="text-ink-muted absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2" />
              <Input
                type="text"
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-outline bg-surface-low focus:border-primary text-ink h-8 pr-8 pl-8 text-sm transition-colors duration-200"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-ink-muted hover:text-link absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 transition-colors duration-200"
                  aria-label="Clear search"
                >
                  <IconX className="h-3 w-3" />
                </button>
              )}
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarHeader>

      <SidebarContent>
        {!hasResults ? (
          <SidebarGroup>
            <SidebarGroupContent>
              <div className="px-4 py-8 text-center">
                <div className="bg-surface-high mx-auto mb-3 grid size-12 place-items-center rounded-md">
                  <IconSearch className="text-link size-6" />
                </div>
                <p className="text-ink text-sm font-medium">No items found</p>
                <p className="text-ink-muted mt-1 text-xs">for &ldquo;{searchQuery}&rdquo;</p>
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : (
          <NavMain
            items={filteredNavMain}
            // The claim check must run against the FULL tree, or filtering would
            // make an in-nav page look off-nav and spawn a duplicate ghost row.
            routes={config.navMain}
            ghosts={config.navGhosts}
            showGhost={!searchQuery.trim()}
          />
        )}
      </SidebarContent>

      <SidebarFooter className="border-outline/60 border-t">
        <NavUser user={config.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
