// Shared types for the delivery assignment weight management system
import { BaseEntity } from "./base-entity";

export interface DeliveryAssignmentWeight extends BaseEntity {
  distance: number
  rating: number
  workload: number
}

export type DeliveryAssignmentWeightFormData = Pick<DeliveryAssignmentWeight, 'distance' | 'rating' | 'workload'>

export interface DeliveryAssignmentWeightModalProps {
  mode?: "create" | "edit"
  deliveryAssignmentWeightData?: DeliveryAssignmentWeight
  trigger?: React.ReactNode
  onSuccess?: () => void
}

export interface DeliveryAssignmentWeightFormProps {
  mode?: "create" | "edit"
  initialData?: DeliveryAssignmentWeight
  onSuccess?: () => void
}

export interface DeleteDeliveryAssignmentWeightModalProps {
  deliveryAssignmentWeightName: string
  onConfirm: () => void
  trigger?: React.ReactNode
}
