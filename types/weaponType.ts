import { BaseEntity } from "./base-entity"

export interface WeaponType extends BaseEntity {
  name: string
  description?: string
  code?: string
  isActive: boolean
}

// Form DTOs
export interface WeaponTypeForm extends WeaponType {
  // Add any form-specific fields here
  mode?: "create" | "edit"
}

export interface WeaponTypeFormProps {
  formData: WeaponTypeForm
  onSubmit: (data: WeaponTypeForm) => void
  onCancel: () => void
  isLoading?: boolean
  mode?: "create" | "edit"
}
