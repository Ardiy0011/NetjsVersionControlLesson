"use client"

import * as React from "react"
import {
  IconLayoutGrid,
  IconHome,
  IconUser,
  IconSettings,
  IconTool,
  IconDeviceMobile,
  IconGlobe,
  IconFileText,
  IconTargetArrow,
  IconChartBar,
} from "@tabler/icons-react"

import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export interface ModuleItem {
  id: string
  name: string
  icon: string
  url: string
  isNew?: boolean
  isPreview?: boolean
}

const moduleIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  home: IconHome,
  gun: IconTargetArrow,
  user: IconUser,
  tools: IconTool,
  'bar-chart': IconChartBar,
  mobile: IconDeviceMobile,
  globe: IconGlobe,
  settings: IconSettings,
  'file-text': IconFileText,
  dashboard: IconHome,
}

const getModuleIcon = (iconName: string) => {
  return moduleIcons[iconName] || IconLayoutGrid
}

import { moduleCategories } from '@/config/modules';
import { navPath } from '@/services/service';
const modules = moduleCategories.find(cat => cat.name === 'GWMS Modules')?.modules || [];

export function ModuleSwitcher() {
  const handleModuleClick = (url: string) => {
    window.location.href = navPath(url)
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="w-auto h-auto p-2 ml-4 flex items-center justify-center hover:bg-teal-50 dark:hover:bg-teal-950/20 transition-colors duration-200 group"
          aria-label="Open module switcher"
        >
          <IconLayoutGrid
            style={{ width: '28px', height: '28px', minWidth: '28px', minHeight: '28px' }}
            className="!w-7 !h-7 text-muted-foreground group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors duration-200"
          />
          
        </Button>
      </PopoverTrigger>
    
      <PopoverContent 
        className="w-[400px] p-0 rounded-lg shadow-lg border bg-background/95 backdrop-blur-sm" 
        style={{ marginLeft: 16 }}
        sideOffset={4}
      >
        {/* Header - Teal themed */}
        <div className="px-4 py-3 border-b bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-teal-500 rounded-sm">
              <IconTargetArrow className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                GWMS Portal
              </h3>
              <p className="text-xs text-muted-foreground">
                Weapon Management System
              </p>
            </div>
          </div>
        </div>

        {/* Grid Content - Original structure with Azure styling */}
        <div className="p-4">
          <div className="grid grid-cols-3 gap-3">
            {modules.map((module) => {
              const Icon = getModuleIcon(module.icon)
              return (
                <button
                  key={module.id}
                  onClick={() => handleModuleClick(module.url)}
                  className="group relative flex flex-col items-center justify-center p-3 rounded-md hover:bg-accent/50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring hover:shadow-sm border border-transparent hover:border-border"
                  style={{ minHeight: 80 }}
                >
                  {/* Icon container - Teal theme */}
                  <div className="w-10 h-10 bg-teal-500 rounded-sm flex items-center justify-center mb-2 group-hover:bg-teal-600 transition-colors duration-200">
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  
                  {/* Module name */}
                  <span className="text-xs font-medium text-center text-foreground group-hover:text-teal-600 transition-colors duration-200 leading-tight">
                    {module.name}
                  </span>

                  {/* Badges */}
                  {(module.isNew || module.isPreview) && (
                    <div className="absolute -top-1 -right-1">
                      {module.isNew && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-teal-500 text-white border-0">
                          New
                        </Badge>
                      )}
                      {module.isPreview && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-teal-300 text-teal-600 bg-teal-50 dark:bg-teal-950/20">
                          Preview
                        </Badge>
                      )}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
        
        {/* Footer - Azure inspired */}
        <div className="px-4 py-2 border-t bg-muted/10">
          <p className="text-xs text-muted-foreground text-center">
            {modules.length} applications available
          </p>
        </div>
      </PopoverContent>
    </Popover>
  )
}