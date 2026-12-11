import {
  BarChart3,
  Boxes,
  Briefcase,
  Building2,
  CreditCard,
  FileText,
  Globe,
  LayoutGrid,
  LineChart,
  Package,
  PieChart,
  Settings,
  ShieldCheck,
  Truck,
  UserRound,
  Users,
  Wallet,
  Wrench,
} from "lucide-react"
import type { IconType } from "./data"

/**
 * Icon keys the backend can store on an application (Application.IconKey) mapped
 * to the lucide components the landing carousel draws.
 *
 * An explicit allow-list rather than a dynamic lookup: the key comes from a
 * database row, and importing lucide by arbitrary string would both defeat
 * tree-shaking and let a typo take the page down. Unknown keys fall back.
 *
 * The authenticated app has its own Tabler-based resolver in utils/icons.ts —
 * these are separate on purpose, since the two surfaces use different icon sets.
 */
const LANDING_ICONS: Record<string, IconType> = {
  BarChart3,
  Boxes,
  Briefcase,
  Building2,
  CreditCard,
  FileText,
  Globe,
  LayoutGrid,
  LineChart,
  Package,
  PieChart,
  Settings,
  ShieldCheck,
  Truck,
  UserRound,
  Users,
  Wallet,
  Wrench,
}

/** Used when an app has no icon key, or one we don't recognise. */
export const DEFAULT_LANDING_ICON: IconType = LayoutGrid

/** Resolve a stored icon key to a component, case-insensitively. */
export function getLandingIcon(key?: string | null): IconType {
  if (!key) return DEFAULT_LANDING_ICON

  const match = Object.keys(LANDING_ICONS).find(
    (k) => k.toLowerCase() === key.trim().toLowerCase(),
  )
  return match ? LANDING_ICONS[match] : DEFAULT_LANDING_ICON
}
