// Shared types for the currency management system
import { BaseEntity } from "./base-entity";

export interface Currency extends BaseEntity {
  code: string
  name: string
  description: string
  symbol: string
  subUnit: string
  separator: string
  decimalIndicator: string
}

export type CurrencyFormData = Pick<Currency, 'code' | 'name' | 'description' | 'symbol' | 'subUnit' | 'separator' | 'decimalIndicator'>

export interface CurrencyModalProps {
  mode?: "create" | "edit"
  currencyData?: Currency
  trigger?: React.ReactNode
  onSuccess?: () => void
}

export interface CurrencyFormProps {
  mode?: "create" | "edit"
  initialData?: Currency
  onSuccess?: () => void
}

export interface DeleteCurrencyModalProps {
  currencyName: string
  onConfirm: () => void
  trigger?: React.ReactNode
}
