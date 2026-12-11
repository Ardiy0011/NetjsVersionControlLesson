"use client"

import { useEffect, useState } from "react"
import { user as sibaUser, storage } from "@sibaui/core"

/**
 * The signed-in user, shared and live.
 *
 * `@sibaui/core` keeps the record in sessionStorage, and sessionStorage fires no
 * event in the tab that wrote it — so the page that changed the profile (a new
 * picture, a renamed user) updated its own state while every other mounted
 * component kept the copy it read on mount. That is why the app-bar avatar
 * stayed stale after an upload.
 *
 * Writes go through `setCurrentUser`, which persists *and* broadcasts;
 * `useCurrentUser` subscribes. Same shape as `lib/card-style.ts`.
 */

const EVENT = "siba:user"

/** The core `User` plus the fields this app stores alongside it. */
export type CurrentUser = Partial<ReturnType<typeof sibaUser.getUser>> & {
  avatarUrl?: string | null
}

export function getCurrentUser(): CurrentUser | null {
  if (typeof window === "undefined") return null
  try {
    return (sibaUser.getUser?.() ?? storage.getJsonSession("user") ?? null) as CurrentUser | null
  } catch {
    return null
  }
}

/** Persist the user record and tell every mounted subscriber about it. */
export function setCurrentUser(u: CurrentUser): void {
  sibaUser.setUser(u as Parameters<typeof sibaUser.setUser>[0])
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: u }))
  }
}

/**
 * The current user, live. Null and `ready: false` on the server and on the first
 * client render so hydration matches, then synced after mount and on every
 * `setCurrentUser`.
 *
 * `ready` matters for avatars: before it flips we don't yet know whether the
 * user has an uploaded picture, so callers should show a loader rather than
 * flashing the generated placeholder and then swapping it out.
 */
export function useCurrentUser(): { user: CurrentUser | null; ready: boolean } {
  const [state, setState] = useState<{ user: CurrentUser | null; ready: boolean }>({
    user: null,
    ready: false,
  })

  useEffect(() => {
    const sync = () => setState({ user: getCurrentUser(), ready: true })
    sync()
    window.addEventListener(EVENT, sync)
    return () => window.removeEventListener(EVENT, sync)
  }, [])

  return state
}

/** `firstName lastName`, falling back to the username. */
export function displayName(u: CurrentUser | null, fallback = "User"): string {
  if (!u) return fallback
  const full = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim()
  return full || u.userName || fallback
}
