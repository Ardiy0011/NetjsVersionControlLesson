// Organization types
import { BaseEntity } from "./base-entity";
import { User } from "./user";

export interface Organization extends BaseEntity {
  name: string;
  description?: string;
  logoUrl?: string;
  address?: string;
  contactEmail?: string;
  contactPhone?: string;
  websiteUrl?: string;
  industry?: string;
  size?: number; // Number of employees
  active: boolean;
  users?: User[];
  // Add any other fields that might be relevant for your application
}

export interface UserOrganization {
  userId: string;
  organizationId: string;
  organizationName: string;
  role: 'owner' | 'admin' | 'member' | 'guest';
  joinedDate: string;
  lastAccess?: string;
}
