"use client"

import React, { useState } from "react"
import { useServerInsertedHTML } from "next/navigation"
import { ServerStyleSheet, StyleSheetManager } from "styled-components"

/**
 * styled-components SSR registry for the Next.js App Router.
 *
 * Without this, styled-components CSS is only injected on the client after
 * hydration, so pages render as unstyled HTML for a beat before the styles
 * "pop in" (FOUC). This collects the styles during server rendering and injects
 * them into the streamed HTML via useServerInsertedHTML, so the markup arrives
 * already styled. Pair with `compiler.styledComponents` in next.config.ts.
 */
export default function StyledComponentsRegistry({
  children,
}: {
  children: React.ReactNode
}) {
  const [styledComponentsStyleSheet] = useState(() => new ServerStyleSheet())

  useServerInsertedHTML(() => {
    const styles = styledComponentsStyleSheet.getStyleElement()
    styledComponentsStyleSheet.instance.clearTag()
    return <>{styles}</>
  })

  // On the client, styled-components manages injection itself.
  if (typeof window !== "undefined") return <>{children}</>

  return (
    <StyleSheetManager sheet={styledComponentsStyleSheet.instance}>
      {children}
    </StyleSheetManager>
  )
}
