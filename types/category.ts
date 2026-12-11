// Shared types for the category management system
import { BaseEntity } from "./base-entity";

export interface Category extends BaseEntity {
  code: string
  name: string
  description: string
  svgIcon: string
}

export type CategoryFormData = Pick<Category, 'code' | 'name' | 'description' | 'svgIcon'>

export interface CategoryModalProps {
  mode?: "create" | "edit"
  categoryData?: Category
  trigger?: React.ReactNode
  onSuccess?: () => void
}

export interface CategoryFormProps {
  mode?: "create" | "edit"
  initialData?: Category
  onSuccess?: () => void
}

export interface DeleteCategoryModalProps {
  categoryName: string
  onConfirm: () => void
  trigger?: React.ReactNode
}
