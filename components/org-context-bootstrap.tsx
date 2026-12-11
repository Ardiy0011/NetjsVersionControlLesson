"use client"

import { useEffect } from "react"
import { ensureOrgContext } from "@/lib/enter-app"

/**
 * Re-establishes the selected-organization context (`ouid` sessionStorage) when
 * the app is opened without one — fresh tab, middleware bounce, direct link.
 * Renders nothing; pages that were already mounted keep their own loading
 * states and pick the context up on their next fetch.
 */
export function OrgContextBootstrap() {
  useEffect(() => {
    void ensureOrgContext()
  }, [])
  return null
}
