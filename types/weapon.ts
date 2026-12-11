import { BaseEntity } from "./base-entity";

export interface Weapon extends BaseEntity {
  serialNumber: string
  type: string
  model: string
  manufacturer?: string
  status: "active" | "maintenance" | "decommissioned"
  location: string
  lastInspection: string
  caliber?: string
  barrelLength?: string
  overallLength?: string
  weight?: string
  capacity?: string
  safetyFeatures?: string[]
  purchaseDate?: string
  purchasePrice?: string
  vendor?: string
  warrantyExpiry?: string
  condition?: string
  notes?: string
}
