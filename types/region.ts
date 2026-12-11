// Shared types for the region management system
import { BaseEntity } from "./base-entity";

export interface Country {
  id: string
  code: string
  name: string
  description?: string
}

export interface Region extends BaseEntity {
  code: string
  name: string
  description: string
  countryId: string
  // Additional display fields for UI
  country?: Country
}

export type RegionFormData = Pick<Region, 'code' | 'name' | 'description' | 'countryId'>

export interface RegionModalProps {
  mode?: "create" | "edit"
  regionData?: Region
  trigger?: React.ReactNode
  onSuccess?: () => void
}

export interface RegionFormProps {
  mode?: "create" | "edit"
  initialData?: Region
  onSuccess?: () => void
}

export interface DeleteRegionModalProps {
  regionName: string
  onConfirm: () => void
  trigger?: React.ReactNode
}
