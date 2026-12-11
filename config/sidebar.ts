"use client";
import { User } from "@/types/user";
import { user } from "@sibaui/core"

export interface SidebarUser {
  name: string
  email: string
  /**
   * Explicit picture URL. Optional — NavUser already treats it that way and
   * falls back to the generated avatar when it is absent. Requiring it here
   * only pushed callers into naming a file that does not exist.
   *
   * If you do set one, it must be a real, reachable URL: an own-origin path
   * needs asset() from services/service.ts, since a bare "/x.png" escapes the
   * basePath.
   */
  avatar?: string
}

export interface SidebarNavItem {
  title: string
  url: string
  icon?: string
  isActive?: boolean
  items?: SidebarNavItem[]
}

export interface SidebarConfig {
  user: SidebarUser
  navMain: SidebarNavItem[]
  /**
   * Routes that are reachable but deliberately NOT permanently listed (Account,
   * Settings, one-off CTAs). The rail surfaces whichever one you're on as a
   * single transient "ghost" row under the last item. Anything off-nav and
   * unregistered still gets a row, labelled from its path.
   */
  navGhosts?: SidebarNavItem[]
  //navClouds: SidebarNavItem[]
}

export const sideBarType = "sidebar"

export const defaultSidebarConfig: SidebarConfig = {
  user: {
    name: "Admin User",
    email: "admin@company.com",
    // No `avatar`: public/avatars/ does not exist, so the old
    // "/avatars/admin.jpg" only ever 404'd. Omitting it takes the documented
    // fallback (the generated avatar) immediately, with no failed request.
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: "dashboard",
      isActive: true,
    },
    {
      title: "Incident Reporting",
      url: "dashboard/incident-reporting",
      icon: "file-text",
    },
    {
      title: "Location Logging",
      url: "/dashboard/location-logging",
      icon: "map-pin",
    },
   
  ]
}


// Alternative sidebar configurations for different layouts
export const adminSidebarConfig: SidebarConfig = {
  user: {
    name: "Admin User",
    email: "admin@company.com",
    // No `avatar`: public/avatars/ does not exist, so the old
    // "/avatars/admin.jpg" only ever 404'd. Omitting it takes the documented
    // fallback (the generated avatar) immediately, with no failed request.
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/admin/dashboard",
      icon: "dashboard",
      isActive: true,
    },
    {
      title: "Enquiries",
      url: "/admin/enquiries",
      icon: "folder",
    },
    {
      title: "Admin Setups",
      url: "#",
      icon: "folder",
      items: [
        {
          title: "Country",
          url: "/admin/country",
        },
        {
          title: "Region",
          url: "/admin/region",
        },
  // ...removed Currency (does not exist)
        {
          title: "Category",
          url: "/admin/category",
        },
       
       
       
      ],
    },
   
     {
      title: "General Settings",
      url: "#",
      icon: "cog",
      items: [
        {
          title: "User Management",
          url: "#",
          items: [
            {
              title: "Users",
              url: "/admin/user",
            },
            // ...removed Roles (does not exist)
          ]
        },
      ],
    },
    
  ]
}

export const userSidebarConfig: SidebarConfig = {
  ...defaultSidebarConfig,
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: "dashboard",
    },
  ], // removed user links to non-existent pages
}

// Helper function to get sidebar configuration by type
export function getSidebarConfig(type: 'default' | 'admin' | 'user' = 'default'): SidebarConfig {
  switch (type) {
    case 'admin':
      return adminSidebarConfig
    case 'user':
      return userSidebarConfig
    default:
      return defaultSidebarConfig
  }
}



export function getUserGlobal(): SidebarUser {
  // In a real application, fetch user data from auth context or API

  const currentUser = (!window) ? user.getUser() : {} as User;
  return {
    name: currentUser?.firstName || "Invalid User",
    email: currentUser?.email || "Invalid Email",
    // See above — no such file; fall through to the generated avatar.
  }
}