import { BaseEntity } from "./base-entity";
import { Weapon } from "./weapon";

export interface Personnel extends BaseEntity {
  firstName: string;
  lastName: string;
  employeeId: string;
  rank: string;
  department: string;
  joinDate: string;
  status: "active" | "inactive" | "on-leave" | "retired";
  contactNumber: string;
  email: string;
  address?: string;
  dateOfBirth?: string;
  emergencyContact?: string;
  bloodType?: string;
  qualifications?: string[];
  assignedWeapons?: WeaponAssignment[];
}

export interface WeaponAssignment {
  weaponId: string;
  weapon?: Weapon;
  assignedDate: string;
  assignedBy: string;
  returnDate?: string;
  returnedBy?: string;
  status: "assigned" | "returned";
  notes?: string;
}

export type PersonnelFormData = Omit<Personnel, "id" | "createdBy" | "createdDate" | "modifiedBy" | "modifiedDate" | "isDeleted" | "assignedWeapons"> & {
  joinDate?: string;
};

export interface PersonnelModalProps {
  mode?: "create" | "edit";
  personnelData?: Personnel;
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

export interface PersonnelFormProps {
  id?: string;
  mode?: "create" | "edit";
  initialData?: Personnel;
  onSuccess?: (personnel: Personnel) => void;
}

export interface WeaponAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  personnel: Personnel;
  onSuccess?: (personnel: Personnel) => void;
}

export interface DeletePersonnelModalProps {
  personnelName: string;
  onConfirm: () => void;
  trigger?: React.ReactNode;
}
