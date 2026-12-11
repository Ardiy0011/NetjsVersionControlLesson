import { BaseEntity } from "./base-entity";

export interface MaintenanceSchedule extends BaseEntity {
  weaponId: string;
  weaponSerialNumber: string;
  weaponModel: string;
  maintenanceType: "routine" | "preventive" | "corrective" | "emergency";
  priority: "low" | "medium" | "high" | "critical";
  scheduledDate: string;
  dueDate: string;
  status: "scheduled" | "in-progress" | "completed" | "overdue" | "cancelled";
  estimatedDuration: number; // in hours
  assignedTechnician?: string;
  description: string;
  checklist?: string[];
  notes?: string;
  completedAt?: string;
  nextMaintenanceDate?: string;
}

export interface MaintenanceRecord extends BaseEntity {
  scheduleId?: string;
  weaponId: string;
  weaponSerialNumber: string;
  weaponModel: string;
  maintenanceType: "routine" | "preventive" | "corrective" | "emergency";
  performedDate: string;
  technician: string;
  duration: number; // in hours
  workPerformed: string;
  partsReplaced?: string[];
  cost?: number;
  condition: "excellent" | "good" | "fair" | "poor";
  issues?: string[];
  recommendations?: string[];
  nextMaintenanceDate?: string;
  photos?: string[];
  notes?: string;
}

export interface MaintenanceChecklist extends BaseEntity {
  maintenanceType: "routine" | "preventive" | "corrective" | "emergency";
  weaponType: string;
  checklistItems: ChecklistItem[];
  estimatedDuration: number;
}

export interface ChecklistItem {
  id: string;
  description: string;
  required: boolean;
  category: "inspection" | "cleaning" | "lubrication" | "adjustment" | "replacement";
  completed?: boolean;
  notes?: string;
}

export interface MaintenanceTechnician extends BaseEntity {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  certifications: string[];
  specializations: string[];
  status: "active" | "inactive" | "training";
  hireDate: string;
  level: "junior" | "senior" | "lead" | "supervisor";
}

export interface MaintenancePart extends BaseEntity {
  partNumber: string;
  name: string;
  description: string;
  category: string;
  manufacturer?: string;
  unitCost: number;
  stockQuantity: number;
  minimumStock: number;
  compatibleWeapons: string[];
  supplier?: string;
  lastOrderDate?: string;
}

export interface MaintenanceStatistics {
  totalScheduled: number;
  completed: number;
  inProgress: number;
  overdue: number;
  averageCompletionTime: number;
  upcomingWeek: number;
  criticalPriority: number;
  costThisMonth: number;
  weaponsUnderMaintenance: number;
}

// Form types
export interface MaintenanceScheduleFormData {
  weaponId: string;
  maintenanceType: "routine" | "preventive" | "corrective" | "emergency";
  priority: "low" | "medium" | "high" | "critical";
  scheduledDate: string;
  dueDate: string;
  assignedTechnician?: string;
  description: string;
  estimatedDuration: number;
  notes?: string;
}

export interface MaintenanceRecordFormData {
  scheduleId?: string;
  weaponId: string;
  maintenanceType: "routine" | "preventive" | "corrective" | "emergency";
  performedDate: string;
  technician: string;
  duration: number;
  workPerformed: string;
  partsReplaced?: string[];
  cost?: number;
  condition: "excellent" | "good" | "fair" | "poor";
  issues?: string[];
  recommendations?: string[];
  nextMaintenanceDate?: string;
  notes?: string;
}

export interface MaintenanceFormProps {
  id?: string;
  mode?: "create" | "edit";
  initialData?: MaintenanceSchedule | MaintenanceRecord;
  onSuccess?: (data: MaintenanceSchedule | MaintenanceRecord) => void;
}
