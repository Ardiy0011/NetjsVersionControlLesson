"use client"

import { useEffect, useState } from "react"

import { getAppearance, type CollapseMode } from "@/lib/appearance"

/** Broadcast when the Appearance settings change the rail's collapse mode. */
export const COLLAPSE_MODE_EVENT = "siba:collapse-mode"

/**
 * The rail's collapse behaviour, live.
 *
 * Starts at `offcanvas` rather than reading storage during render, because the
 * server has no localStorage and a mismatched first render is a hydration
 * error. Nothing flashes: the rail always mounts EXPANDED, and this value only
 * decides what COLLAPSING looks like, so it is not consulted until the user
 * presses the trigger — by which point the effect below has long since run.
 *
 * The event listener is what lets the settings page change the mode and have
 * the rail follow immediately, in the same tab; `storage` events only fire in
 * OTHER tabs, so it alone would leave the current one stale until a reload.
 */
export function useCollapseMode(): CollapseMode {
  const [mode, setMode] = useState<CollapseMode>("offcanvas")

  useEffect(() => {
    const read = () => setMode(getAppearance().collapseMode)
    read()
    window.addEventListener(COLLAPSE_MODE_EVENT, read)
    window.addEventListener("storage", read)
    return () => {
      window.removeEventListener(COLLAPSE_MODE_EVENT, read)
      window.removeEventListener("storage", read)
    }
  }, [])

  return mode
}
