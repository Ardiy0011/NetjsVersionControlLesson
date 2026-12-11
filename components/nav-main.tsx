"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useRef } from "react"
import { getIcon } from "@/utils/icons"
import { getAnimatedIcon, type IconHandle } from "@/utils/animated-icons"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"

// Define the recursive type for menu items
type NavMenuItem = {
  title: string
  url: string
  icon?: string
  items?: NavMenuItem[]
}

/**
 * Does this item own the current route? Deeper items match their sub-routes, so
 * /apps/store also lights up on /apps/store/anything. Collapsible parents carry
 * `url: "#"` and own nothing.
 *
 * EXACT_ONLY is for rows that are an index AND have a sibling row underneath
 * them. Without it both rows highlight at once and the rail reads as though two
 * pages are open — /apps would claim every page in the area.
 *
 * /apps/admin used to be listed here, back when Tenant provisioning was its own
 * row. It isn't anymore: Platform admin is the single console row and owns its
 * sub-pages, so an operator on /apps/admin/provisioning sees the row they came
 * through still lit rather than the rail going blank under them.
 */
const EXACT_ONLY = new Set(["/apps"])

function isItemActive(url: string, pathname: string): boolean {
  if (!url || url === "#") return false
  return EXACT_ONLY.has(url)
    ? pathname === url
    : pathname === url || pathname.startsWith(url + "/")
}

/** Any item in the tree, at any depth, claiming the current route. */
function treeClaims(items: NavMenuItem[], pathname: string): boolean {
  return items.some(
    (i) => isItemActive(i.url, pathname) || (i.items ? treeClaims(i.items, pathname) : false),
  )
}

/** Route segments that are ids, not names — never a good row label. */
const ID_SEGMENT = /^\d+$|^[0-9a-f]{8}-[0-9a-f]{4}-/i

/** Last human-readable segment, title-cased: "/apps/register-organization" → "Register organization". */
function titleFromPath(pathname: string): string {
  const seg = pathname.split("/").filter(Boolean).filter((s) => !ID_SEGMENT.test(s)).pop() ?? ""
  const words = seg.replace(/[-_]+/g, " ").trim()
  return words ? words[0].toUpperCase() + words.slice(1) : "Current page"
}

/**
 * The current page, when it isn't in the nav.
 *
 * Pages reached from the header dropdown (Account, Settings) or a one-off CTA
 * would otherwise clear every highlight and leave the rail reading as "nowhere".
 * This is a single transient slot under the last item: it appears for whichever
 * off-nav page you're on, and is replaced when you move to another one.
 *
 * It's tinted with the STEEL end of the primary gradient rather than the
 * electric primary the permanent rows use — same family, visibly lighter weight,
 * so a glance still says this row is a passer-by and not part of the nav.
 */
function GhostNavItem({ item }: { item: NavMenuItem }) {
  const AnimatedIcon = item.icon ? getAnimatedIcon(item.icon) : undefined
  const IconComponent = getIcon(item.icon ?? "circle-dashed") ?? getIcon("circle-dashed")

  return (
    <SidebarMenuItem className="animate-fade-in">
      <SidebarMenuButton
        asChild
        isActive
        tooltip={item.title}
        className="hover:bg-primary-to/16 data-[active=true]:bg-primary-to/12 data-[active=true]:hover:bg-primary-to/16 data-[active=true]:text-ink data-[active=true]:font-medium group/button transition-colors duration-200"
      >
        <Link href={item.url}>
          {AnimatedIcon ? (
            <AnimatedIcon size={20} className="text-primary-to shrink-0" />
          ) : (
            IconComponent && (
              <IconComponent className="text-primary-to transition-colors duration-200" />
            )
          )}
          <span className="text-ink transition-colors duration-200">{item.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

// Recursive component for rendering nested menu items
function NavItem({
  item,
  level = 0,
}: {
  item: NavMenuItem
  level?: number
}) {
  const IconComponent = item.icon ? getIcon(item.icon) : null
  const AnimatedIcon = item.icon ? getAnimatedIcon(item.icon) : undefined
  const ChevronRightIcon = getIcon("chevron-right")
  const FolderIcon = getIcon("folder")

  const pathname = usePathname()
  const isActive = isItemActive(item.url, pathname)

  /**
   * Play the animation on ROW hover, not icon hover.
   *
   * The library animates on the glyph's own mouseenter, but the glyph is 20px
   * at the far left of a row you aim at by its label — you can hover, read and
   * click the row without the pointer ever crossing it. Driving it from the
   * button means the movement happens when attention is actually on the row.
   *
   * Held in a ref rather than state on purpose: this must not re-render every
   * row in the rail on every pointer move across it.
   */
  const animatedIcon = useRef<IconHandle>(null)

  // If item has sub-items, make it collapsible
  if (item.items && item.items.length > 0) {
    return (
      <Collapsible key={item.title} className="group/collapsible">
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              tooltip={item.title}
              className="hover:bg-surface-high data-[state=open]:bg-surface-high data-[state=open]:text-ink group/button transition-colors duration-200"
            >
              {level === 0 && IconComponent && (
                <IconComponent className="text-link group-hover/button:text-primary group-data-[state=open]/button:text-primary transition-colors duration-200" />
              )}
              {level === 0 && !IconComponent && FolderIcon && (
                <FolderIcon className="text-ink-muted group-hover/button:text-link group-data-[state=open]/button:text-link transition-colors duration-200" />
              )}
              <span className="text-ink group-hover/button:text-ink transition-colors duration-200">
                {item.title}
              </span>
              {ChevronRightIcon && (
                <ChevronRightIcon className="text-ink-muted group-hover/button:text-link group-data-[state=open]/collapsible:rotate-90 ml-auto transition-transform duration-200" />
              )}
            </SidebarMenuButton>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub className="border-outline ml-3 border-l-2">
              {item.items.map((subItem) => (
                <SidebarMenuSubItem key={subItem.title}>
                  <NavItem item={subItem} level={level + 1} />
                </SidebarMenuSubItem>
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
    )
  }

  // Regular menu item without sub-items
  if (level === 0) {
    return (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton
          /* In `icon` collapse mode this IS the row's label — the text is
             off-screen. `rail-tip` gives it the rail's gradient rather than
             the flat --primary of the generic tooltip. Radix hides it whenever
             the rail is expanded, so it costs nothing in the default mode. */
          tooltip={{ children: item.title, className: "rail-tip" }}
          asChild
          isActive={isActive}
          className="hover:bg-surface-high data-[active=true]:bg-primary/15 data-[active=true]:hover:bg-primary/20 data-[active=true]:text-ink data-[active=true]:font-medium group/button transition-colors duration-200"
          // No-ops for the rows with a plain glyph — the ref is simply never attached.
          onMouseEnter={() => animatedIcon.current?.startAnimation()}
          onMouseLeave={() => animatedIcon.current?.stopAnimation()}
        >
          <Link href={item.url}>
            {AnimatedIcon ? (
              /* `size` in pixels, matching the rail's `[&>svg]:size-5`: this
                 renders a <div> around its <svg>, so that selector can't reach
                 the glyph and a class would size the wrapper only. */
              <AnimatedIcon
                ref={animatedIcon}
                size={20}
                className="text-link group-hover/button:text-primary group-data-[active=true]/button:text-primary shrink-0 transition-colors duration-200"
              />
            ) : (
              IconComponent && (
                <IconComponent className="text-link group-hover/button:text-primary group-data-[active=true]/button:text-primary transition-colors duration-200" />
              )
            )}
            <span className="text-ink group-hover/button:text-ink transition-colors duration-200">
              {item.title}
            </span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  // Sub-menu item
  return (
    <SidebarMenuSubButton
      asChild
      isActive={isActive}
      className="hover:bg-surface-high hover:text-ink data-[active=true]:bg-primary/15 data-[active=true]:hover:bg-primary/20 data-[active=true]:text-ink pl-6 transition-colors duration-200"
    >
      <Link href={item.url}>
        <span>{item.title}</span>
      </Link>
    </SidebarMenuSubButton>
  )
}

export function NavMain({
  items,
  ghosts = [],
  routes = items,
  showGhost = true,
}: {
  /** What to render — already search-filtered. */
  items: NavMenuItem[]
  /** Off-nav routes worth a proper title and icon when you're on one. */
  ghosts?: NavMenuItem[]
  /** The UNFILTERED tree — a search-filtered `items` must not make an in-nav page look off-nav. */
  routes?: NavMenuItem[]
  showGhost?: boolean
}) {
  const pathname = usePathname()

  // Registered ghosts win; anything else off-nav still gets a row, labelled from
  // its path, so no page ever leaves the rail blank.
  const ghost =
    showGhost && !treeClaims(routes, pathname)
      ? (ghosts.find((g) => isItemActive(g.url, pathname)) ?? {
          title: titleFromPath(pathname),
          url: pathname,
        })
      : null

  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-1">
        <SidebarMenu className="space-y-1">
          {items.map((item) => (
            <div key={item.title} className="relative">
              <NavItem item={item} level={0} />
              {/* Subtle tonal separator — no hard divider (flat system). */}
              <div className="via-outline absolute right-4 bottom-0 left-4 h-px bg-gradient-to-r from-transparent to-transparent" />
            </div>
          ))}
          {ghost && <GhostNavItem item={ghost} />}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
