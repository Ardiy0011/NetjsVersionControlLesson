// Shared types for the country management system
import { BaseEntity } from "./base-entity";

export interface Currency {
  id: string
  code: string
  name: string
  symbol?: string
}

export interface Country extends BaseEntity {
  code: string
  name: string
  description: string
  currencyId: string
  // Additional display fields for UI
  currency?: Currency
}

export type CountryFormData = Pick<Country, 'code' | 'name' | 'description' | 'currencyId'>

export interface CountryModalProps {
  mode?: "create" | "edit"
  countryData?: Country
  trigger?: React.ReactNode
  onSuccess?: () => void
}

export interface CountryFormProps {
  mode?: "create" | "edit"
  initialData?: Country
  onSuccess?: () => void
}

export interface DeleteCountryModalProps {
  countryName: string
  onConfirm: () => void
  trigger?: React.ReactNode
}
