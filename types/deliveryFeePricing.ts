// Shared types for the delivery fee pricing management system
import { BaseEntity } from "./base-entity";

export interface DeliveryFeePricing extends BaseEntity {
  baseFee: number
  distanceRate: number
}

export type DeliveryFeePricingFormData = Pick<DeliveryFeePricing, 'baseFee' | 'distanceRate'>

export interface DeliveryFeePricingModalProps {
  mode?: "create" | "edit"
  deliveryFeePricingData?: DeliveryFeePricing
  trigger?: React.ReactNode
  onSuccess?: () => void
}

export interface DeliveryFeePricingFormProps {
  mode?: "create" | "edit"
  initialData?: DeliveryFeePricing
  onSuccess?: () => void
}

export interface DeleteDeliveryFeePricingModalProps {
  deliveryFeePricingName: string
  onConfirm: () => void
  trigger?: React.ReactNode
}
