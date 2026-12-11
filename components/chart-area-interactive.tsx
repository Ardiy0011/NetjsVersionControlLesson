"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import { useIsMobile } from "@/hooks/use-mobile"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"

export const description = "An interactive area chart"

const chartData = [
  { date: "2024-04-01", weapons: 145, incidents: 3 },
  { date: "2024-04-02", weapons: 152, incidents: 2 },
  { date: "2024-04-03", weapons: 158, incidents: 1 },
  { date: "2024-04-04", weapons: 162, incidents: 4 },
  { date: "2024-04-05", weapons: 168, incidents: 2 },
  { date: "2024-04-06", weapons: 175, incidents: 1 },
  { date: "2024-04-07", weapons: 180, incidents: 3 },
  { date: "2024-04-08", weapons: 185, incidents: 1 },
  { date: "2024-04-09", weapons: 190, incidents: 2 },
  { date: "2024-04-10", weapons: 195, incidents: 1 },
  { date: "2024-04-11", weapons: 200, incidents: 0 },
  { date: "2024-04-12", weapons: 205, incidents: 2 },
  { date: "2024-04-13", weapons: 210, incidents: 1 },
  { date: "2024-04-14", weapons: 215, incidents: 3 },
  { date: "2024-04-15", weapons: 220, incidents: 1 },
    { date: "2024-04-16", weapons: 225, incidents: 2 },
  { date: "2024-04-17", weapons: 230, incidents: 1 },
  { date: "2024-04-18", weapons: 235, incidents: 0 },
  { date: "2024-04-19", weapons: 240, incidents: 2 },
  { date: "2024-04-20", weapons: 245, incidents: 1 },
  { date: "2024-04-21", weapons: 250, incidents: 1 },
  { date: "2024-04-22", weapons: 255, incidents: 0 },
  { date: "2024-04-23", weapons: 260, incidents: 3 },
  { date: "2024-04-24", weapons: 265, incidents: 1 },
  { date: "2024-04-25", weapons: 270, incidents: 2 },
  { date: "2024-04-26", weapons: 275, incidents: 1 },
  { date: "2024-04-27", weapons: 280, incidents: 0 },
  { date: "2024-04-28", weapons: 285, incidents: 1 },
  { date: "2024-04-29", weapons: 290, incidents: 2 },
  { date: "2024-04-30", weapons: 295, incidents: 1 },
  { date: "2024-05-01", weapons: 300, incidents: 0 },
  { date: "2024-05-02", weapons: 305, incidents: 2 },
  { date: "2024-05-03", weapons: 310, incidents: 1 },
  { date: "2024-05-04", weapons: 315, incidents: 1 },
  { date: "2024-05-05", weapons: 320, incidents: 0 },
  { date: "2024-05-06", weapons: 325, incidents: 3 },
  { date: "2024-05-07", weapons: 330, incidents: 1 },
  { date: "2024-05-08", weapons: 335, incidents: 2 },
  { date: "2024-05-09", weapons: 340, incidents: 0 },
  { date: "2024-05-10", weapons: 345, incidents: 1 },
  { date: "2024-05-11", weapons: 350, incidents: 1 },
  { date: "2024-05-12", weapons: 355, incidents: 2 },
  { date: "2024-05-13", weapons: 360, incidents: 0 },
  { date: "2024-05-14", weapons: 365, incidents: 1 },
  { date: "2024-05-15", weapons: 370, incidents: 1 },
  { date: "2024-05-16", weapons: 375, incidents: 0 },
  { date: "2024-05-17", weapons: 380, incidents: 2 },
  { date: "2024-05-18", weapons: 385, incidents: 1 },
  { date: "2024-05-19", weapons: 390, incidents: 0 },
  { date: "2024-05-20", weapons: 395, incidents: 1 },
  { date: "2024-05-21", weapons: 400, incidents: 2 },
  { date: "2024-05-22", weapons: 405, incidents: 0 },
  { date: "2024-05-23", weapons: 410, incidents: 1 },
  { date: "2024-05-24", weapons: 415, incidents: 1 },
  { date: "2024-05-25", weapons: 420, incidents: 0 },
  { date: "2024-05-26", weapons: 425, incidents: 2 },
  { date: "2024-05-27", weapons: 430, incidents: 1 },
  { date: "2024-05-28", weapons: 435, incidents: 0 },
  { date: "2024-05-29", weapons: 440, incidents: 1 },
  { date: "2024-05-30", weapons: 445, incidents: 2 },
  { date: "2024-05-31", weapons: 450, incidents: 0 },
  { date: "2024-06-01", weapons: 455, incidents: 1 },
  { date: "2024-06-02", weapons: 460, incidents: 1 },
  { date: "2024-06-03", weapons: 465, incidents: 0 },
  { date: "2024-06-04", weapons: 470, incidents: 2 },
  { date: "2024-06-05", weapons: 475, incidents: 1 },
  { date: "2024-06-06", weapons: 480, incidents: 0 },
  { date: "2024-06-07", weapons: 485, incidents: 1 },
  { date: "2024-06-08", weapons: 490, incidents: 2 },
  { date: "2024-06-09", weapons: 495, incidents: 0 },
  { date: "2024-06-10", weapons: 500, incidents: 1 },
  { date: "2024-06-11", weapons: 505, incidents: 1 },
  { date: "2024-06-12", weapons: 510, incidents: 0 },
  { date: "2024-06-13", weapons: 515, incidents: 2 },
  { date: "2024-06-14", weapons: 520, incidents: 1 },
  { date: "2024-06-15", weapons: 525, incidents: 0 },
  { date: "2024-06-16", weapons: 530, incidents: 1 },
  { date: "2024-06-17", weapons: 535, incidents: 1 },
  { date: "2024-06-18", weapons: 540, incidents: 0 },
  { date: "2024-06-19", weapons: 545, incidents: 2 },
  { date: "2024-06-20", weapons: 550, incidents: 1 },
  { date: "2024-06-21", weapons: 555, incidents: 0 },
  { date: "2024-06-22", weapons: 560, incidents: 1 },
  { date: "2024-06-23", weapons: 565, incidents: 1 },
  { date: "2024-06-24", weapons: 570, incidents: 0 },
  { date: "2024-06-25", weapons: 575, incidents: 2 },
  { date: "2024-06-26", weapons: 580, incidents: 1 },
  { date: "2024-06-27", weapons: 585, incidents: 0 },
  { date: "2024-06-28", weapons: 590, incidents: 1 },
  { date: "2024-06-29", weapons: 595, incidents: 1 },
  { date: "2024-06-30", weapons: 600, incidents: 0 },
]

const chartConfig = {
  registrations: {
    label: "Weapon Registrations",
  },
  weapons: {
    label: "Registered Weapons",
    color: "var(--primary)",
  },
  incidents: {
    label: "Security Incidents",
    color: "hsl(var(--destructive))",
  },
} satisfies ChartConfig

export function ChartAreaInteractive() {
  const isMobile = useIsMobile()
  const [timeRange, setTimeRange] = React.useState("90d")

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("7d")
    }
  }, [isMobile])

  const filteredData = chartData.filter((item) => {
    const date = new Date(item.date)
    const referenceDate = new Date("2024-06-30")
    let daysToSubtract = 90
    if (timeRange === "30d") {
      daysToSubtract = 30
    } else if (timeRange === "7d") {
      daysToSubtract = 7
    }
    const startDate = new Date(referenceDate)
    startDate.setDate(startDate.getDate() - daysToSubtract)
    return date >= startDate
  })

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Weapon Registration & Security Trends</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Registration growth and incident tracking for the last 3 months
          </span>
          <span className="@[540px]/card:hidden">Last 3 months trends</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={setTimeRange}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:!px-4 @[767px]/card:flex"
          >
            <ToggleGroupItem value="90d">Last 3 months</ToggleGroupItem>
            <ToggleGroupItem value="30d">Last 30 days</ToggleGroupItem>
            <ToggleGroupItem value="7d">Last 7 days</ToggleGroupItem>
          </ToggleGroup>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger
              className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Select a value"
            >
              <SelectValue placeholder="Last 3 months" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="90d" className="rounded-lg">
                Last 3 months
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                Last 30 days
              </SelectItem>
              <SelectItem value="7d" className="rounded-lg">
                Last 7 days
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[250px] w-full"
        >
          <AreaChart data={filteredData}>
            <defs>
              <linearGradient id="fillWeapons" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-weapons)"
                  stopOpacity={1.0}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-weapons)"
                  stopOpacity={0.1}
                />
              </linearGradient>
              <linearGradient id="fillIncidents" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-incidents)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-incidents)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(value) => {
                const date = new Date(value)
                return date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })
              }}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => {
                    return new Date(value).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  }}
                  indicator="dot"
                />
              }
            />
            <Area
              dataKey="incidents"
              type="natural"
              fill="url(#fillIncidents)"
              stroke="var(--color-incidents)"
              stackId="a"
            />
            <Area
              dataKey="weapons"
              type="natural"
              fill="url(#fillWeapons)"
              stroke="var(--color-weapons)"
              stackId="a"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
