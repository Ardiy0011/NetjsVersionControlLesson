"use client"

import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"

import { cn } from "@/lib/utils"

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      // Fluent tab list: no tray, no segmented-control pill. The strip is
      // transparent and the active tab is marked by an indicator bar (see the
      // trigger), which is what makes tabs read as navigation rather than as a
      // group of toggle buttons.
      className={cn(
        "text-muted-foreground inline-flex w-fit items-center justify-start gap-1",
        className
      )}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      // `fluent-tab` draws the indicator: a rounded 2px bar that grows from the
      // centre of the bottom edge when this tab activates. Selection is carried
      // by that bar plus a weight change — no fill, no shadow — so the strip
      // stays flat. Triggers are content-width (Fluent tabs are not stretched)
      // and the hover tint is the same tonal step used everywhere else.
      className={cn(
        "fluent-tab text-muted-foreground data-[state=active]:text-ink hover:bg-surface-high/60 hover:text-ink inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-[color,background-color] fluent-focus disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
