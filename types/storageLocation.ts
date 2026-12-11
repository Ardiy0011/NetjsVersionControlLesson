import { BaseEntity } from "./base-entity"

export interface StorageLocation extends BaseEntity {
  name: string
  description?: string
  code?: string
  address?: string
  securityLevel?: number
  capacity?: number
  currentCount?: number
  isActive: boolean
}

// Form DTOs
export interface StorageLocationFormSchema {
  id?: string
  name: string
  code?: string
  description?: string
  address?: string
  securityLevel?: number
  capacity?: number
  currentCount?: number
  isActive: boolean
  createdBy?: string
  createdDate?: string
  mode?: "create" | "edit"
}
