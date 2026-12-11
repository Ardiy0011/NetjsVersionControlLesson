import { BaseEntity } from "./base-entity"

export interface Manufacturer extends BaseEntity {
  name: string
  description?: string
  code?: string
  country?: string
  website?: string
  contactEmail?: string
  contactPhone?: string
  isActive: boolean
}

// Form DTOs
export interface ManufacturerForm extends Manufacturer {
  // Add any form-specific fields here
  mode?: "create" | "edit"
}

export interface ManufacturerFormProps {
  formData: ManufacturerForm
  onSubmit: (data: ManufacturerForm) => void
  onCancel: () => void
  isLoading?: boolean
  mode?: "create" | "edit"
}
