"use client"

import { useEffect, useState } from "react"
import {
  IconDotsVertical,
  IconLogout,
  IconNotification,
  IconUserCircle,
} from "@tabler/icons-react"
import { storage } from "@sibaui/core"

import { ProfilePicture } from "@/components/profile-picture"
import type { AvatarGender } from "@/lib/avatar"
import { useCurrentUser } from "@/lib/current-user"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { signOut } from "@/lib/session"

export function NavUser({
  user,
}: {
  user: {
    name: string
    email: string
    /** Explicit image URL; when absent the gendered DiceBear avatar is used. */
    avatar?: string
    gender?: AvatarGender
  }
}) {
  const { isMobile } = useSidebar()

  // The signed-in user, live — an upload on the account page re-renders this.
  const { user: me, ready } = useCurrentUser()

  // The footer shows the active org (or individual) name, with the signed-in
  // user's email beneath. Read from the session on the client to avoid SSR.
  const [orgName, setOrgName] = useState<string | null>(null)
  useEffect(() => {
    const org = storage.getJsonSession("ouid") as { organizationName?: string } | null
    setOrgName(org?.organizationName ?? null)
  }, [])

  const display = {
    name: orgName || me?.firstName || me?.userName || user.name,
    email: me?.email || user.email,
  }

  const face = (size: number) => (
    <ProfilePicture
      // The uploaded picture wins over whatever the caller passed in.
      src={me?.avatarUrl ?? user.avatar}
      name={display.name}
      gender={me?.gender ?? user.gender}
      size={size}
      pending={!ready}
    />
  )

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-surface-high/60 hover:bg-surface-high/40 group transition-colors duration-200"
            >
              {face(32)}
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{display.name}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {display.email}
                </span>
              </div>
              <IconDotsVertical className="text-muted-foreground ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="glass animate-dropdown w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                {face(32)}
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{display.name}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {display.email}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-outline/40" />
            <DropdownMenuGroup>
              <DropdownMenuItem className="hover:bg-surface-high/60 transition-colors duration-200">
                <IconUserCircle className="text-link" />
                Account
              </DropdownMenuItem>

              <DropdownMenuItem className="hover:bg-surface-high/60 transition-colors duration-200">
                <IconNotification className="text-link" />
                Notifications
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="bg-outline/40" />
            <DropdownMenuItem
              className="text-alert focus:bg-alert/10 focus:text-alert transition-colors duration-200"
              onClick={() => signOut()}
            >
              <IconLogout className="text-alert" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
