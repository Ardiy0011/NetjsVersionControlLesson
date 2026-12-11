// Module configuration inspired by Microsoft Azure Portal
export interface ModuleCategory {
  name: string
  description: string
  modules: ModuleItem[]
}

export interface ModuleItem {
  id: string
  name: string
  description: string
  icon: string
  url: string
  isNew?: boolean
  isPreview?: boolean
  isFavorite?: boolean
}

export const moduleCategories: ModuleCategory[] = [
  {
    name: "Admin Modules",
    description: "Modules for system administrators",
    modules: [
      {
        id: "user-management",
        name: "User Management",
        description: "Manage user accounts and permissions",
        icon: "users",
        url: "/admin/users",
      },
      {
        id: "system-logs",
        name: "System Logs",
        description: "View and manage system logs",
        icon: "log",
        url: "/admin/logs",
      },
      {
        id: "audit-trail",
        name: "Audit Trail",
        description: "View changes and actions taken in the system",
        icon: "audit",
        url: "/admin/audit",
      }
    ]
  }
]

export function getModuleById(moduleId: string): ModuleItem | undefined {
  for (const category of moduleCategories) {
    const mod = category.modules.find(m => m.id === moduleId)
    if (mod) return mod
  }
  return undefined
}

export function getFavoriteModules(): ModuleItem[] {
  const favorites: ModuleItem[] = []
  for (const category of moduleCategories) {
    favorites.push(...category.modules.filter(m => m.isFavorite))
  }
  return favorites
}

export function searchModules(query: string): ModuleItem[] {
  const results: ModuleItem[] = []
  const lowerQuery = query.toLowerCase()
  
  for (const category of moduleCategories) {
    for (const mod of category.modules) {
      if (
        mod.name.toLowerCase().includes(lowerQuery) ||
        mod.description.toLowerCase().includes(lowerQuery) ||
        category.name.toLowerCase().includes(lowerQuery)
      ) {
        results.push(mod)
      }
    }
  }
  
  return results
}
