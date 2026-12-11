import {
  IconActivityHeartbeat,
  IconBuilding,
  IconCamera,
  IconChartBar,
  IconChevronRight,
  IconCircleDashed,
  IconDashboard,
  IconDatabase,
  IconFileAi,
  IconFileDescription,
  IconFileWord,
  IconFolder,
  IconHelp,
  IconListDetails,
  IconReport,
  IconSearch,
  IconSettings,
  IconShieldLock,
  IconUserCircle,
  IconUsers,
  IconUserShield,
  type Icon,
} from "@tabler/icons-react"

// Icon mapping for string identifiers to actual components
export const iconMap: Record<string, Icon> = {
  "dashboard": IconDashboard,
  "activity": IconActivityHeartbeat,
  "list-details": IconListDetails,
  "chart-bar": IconChartBar,
  "folder": IconFolder,
  "users": IconUsers,
  "building": IconBuilding,
  "camera": IconCamera,
  "file-description": IconFileDescription,
  "file-ai": IconFileAi,
  "settings": IconSettings,
  "shield-lock": IconShieldLock,
  "help": IconHelp,
  "search": IconSearch,
  "database": IconDatabase,
  "report": IconReport,
  "file-word": IconFileWord,
  "chevron-right": IconChevronRight,
  "user-circle": IconUserCircle,
  // Static twin of the animated "shield-user" in ./animated-icons. Anything
  // that resolves icons the ordinary way (a collapsed rail, a ghost row on a
  // server-rendered path) still gets the right glyph, just still.
  "shield-user": IconUserShield,
  // The default for a transient (ghost) nav row — reads as "passing through".
  "circle-dashed": IconCircleDashed,
}

// Helper function to get icon component from string identifier
export function getIcon(iconName: string): Icon | undefined {
  return iconMap[iconName]
}
