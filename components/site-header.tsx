"use client"

import Link from "next/link"
import { Settings, UserCircle, LogOut, ShieldCheck, FileText, HelpCircle, Palette, Building2 } from "lucide-react"
import { NotificationBell } from "@/components/notification-bell"
import { CommandPalette } from "@/components/command-palette"
import { AssistantPanel } from "@/components/assistant-panel"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { ProfilePicture } from "@/components/profile-picture"
import { displayName, useCurrentUser } from "@/lib/current-user"
import { signOut } from "@/lib/session"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface SiteHeaderProps {
  /** @deprecated Page titles now live in the content area via <SectionHeader/>. */
  title?: string
}

/**
 * The app bar — mirrors SibaLegal.UI: a 56px glass bar with a gold hairline at
 * the bottom edge, holding a sidebar toggle, search, notifications, and the user
 * avatar menu. No page title lives here (titles sit at the top of each content
 * page). The `title` prop is accepted for backward compatibility but not rendered.
 */
export function SiteHeader(_props: SiteHeaderProps) {
  // Live — re-renders when the account page uploads a new picture or edits the
  // name, so the bar never shows a stale face.
  const { user: me, ready } = useCurrentUser()
  const name = displayName(me)
  const email = me?.email ?? ""

  /** The uploaded picture when there is one; the generated avatar otherwise. */
  const face = (size: number) => (
    <ProfilePicture
      src={me?.avatarUrl}
      name={name}
      gender={me?.gender}
      size={size}
      pending={!ready}
    />
  )

  return (
    <header className="appbar-surface sticky top-0 z-20 flex h-(--header-height) shrink-0 items-center gap-3 px-4 md:px-6">
      {/* Gold hairline pinned to the bottom edge — the SibaLegal appbar accent. */}
      <div className="gold-rule pointer-events-none absolute inset-x-0 bottom-0 opacity-50" />

      <SidebarTrigger className="text-ink-muted hover:text-ink -ml-1 transition-colors duration-200" />

      {/* Search. The control and its results live together in CommandPalette —
          it owns the ⌘K binding, so nothing here needs to know about it. */}
      <CommandPalette />

      <div className="flex-1" />

      {/* Before the bell, deliberately. The bell is where things the system
          wants to tell you arrive; this is where you go to ask. Reading
          left-to-right, asking comes first. */}
      <AssistantPanel />

      <NotificationBell />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Account menu"
            className="ring-gold/50 size-9 overflow-hidden rounded-full ring-1 transition-transform duration-200 hover:scale-105"
          >
            {face(36)}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="glass animate-dropdown w-56 rounded-lg"
        >
          <DropdownMenuLabel className="p-0 font-normal">
            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
              {face(32)}
              <div className="grid flex-1 leading-tight">
                <span className="truncate font-medium">{name}</span>
                {email && <span className="text-ink-muted truncate text-xs">{email}</span>}
              </div>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="bg-outline/40" />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild className="hover:bg-surface-high/60 transition-colors duration-200">
              <Link href="/apps/account">
                <UserCircle className="text-link" />
                Account
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="hover:bg-surface-high/60 transition-colors duration-200">
              <Link href="/org-select">
                <Building2 className="text-link" />
                Change organisation
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="hover:bg-surface-high/60 transition-colors duration-200">
              <Link href="/apps/settings">
                <Settings className="text-link" />
                Settings
              </Link>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator className="bg-outline/40" />
          <DropdownMenuGroup>
            {/* Themes moved OUT of this menu. It is no longer a list of five
                names: it is five themes plus three colour pickers plus the
                rail's collapse behaviour, and none of that fits — or previews
                usefully — in a 224px dropdown. This row opens the section.
                The #appearance hash is what scrolls it into view. */}
            <DropdownMenuItem asChild className="hover:bg-surface-high/60 transition-colors duration-200">
              <Link href="/apps/settings#appearance">
                <Palette className="text-link" />
                Themes
              </Link>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator className="bg-outline/40" />
          <DropdownMenuGroup>
            {/* next/link, NOT a bare <a>: only Link and router navigation get the
                /sibaapps basePath prepended, so raw anchors resolved against the
                parent site's root in production. The /apps/* twins render the
                same documents inside the shell's content area instead of
                replacing it with a standalone page. */}
            <DropdownMenuItem asChild className="hover:bg-surface-high/60 transition-colors duration-200">
              <Link href="/apps/privacy-policy">
                <ShieldCheck className="text-link" />
                Privacy Policy
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="hover:bg-surface-high/60 transition-colors duration-200">
              <Link href="/apps/terms-of-service">
                <FileText className="text-link" />
                Terms of Service
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="hover:bg-surface-high/60 transition-colors duration-200">
              <Link href="/apps/help-center">
                <HelpCircle className="text-link" />
                Help Center
              </Link>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator className="bg-outline/40" />
          <DropdownMenuItem
            className="text-alert focus:bg-alert/10 focus:text-alert transition-colors duration-200"
            onClick={() => signOut()}
          >
            <LogOut className="text-alert" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
