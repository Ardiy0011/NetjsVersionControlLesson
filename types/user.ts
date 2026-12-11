// Shared types for the user management system
import { BaseEntity } from "./base-entity";

export type UserRole = "admin" | "supervisor" | "standard" | "readonly";

export interface UserPermissions {
  canCreateWeapons: boolean;
  canEditWeapons: boolean;
  canDeleteWeapons: boolean;
  canAssignWeapons: boolean;
  canViewSensitiveInfo: boolean;
  canManageUsers: boolean;
  canExportData: boolean;
  canAccessReports: boolean;
  canViewGeoTracking: boolean;
}

export interface User extends BaseEntity {
  firstName: string
  lastName: string
  userName: string
  email: string
  password: string
  gender: string
  phoneNumber: string
  createdBy: string
  redirect: string
  isAdmin: boolean
  twoFactorEnabled: boolean
  role?: UserRole
  permissions?: UserPermissions
  department?: string
  position?: string
  lastLogin?: string
  failedLoginAttempts?: number
  accountLocked?: boolean
  profileImageUrl?: string
  extenstion1: string
  extenstion2: string
  extenstion3: string
  extenstion4: string
  extenstion5: string
}

export type UserFormData = Pick<User, 
  'firstName' | 'lastName' | 'userName' | 'email' | 'password' | 'gender' | 
  'phoneNumber' | 'createdBy' | 'redirect' | 'isAdmin' | 'twoFactorEnabled' |
  'role' | 'permissions' | 'department' | 'position' | 'profileImageUrl' |
  'extenstion1' | 'extenstion2' | 'extenstion3' | 'extenstion4' | 'extenstion5'
>

export interface UserCredentials {
  username: string;
  password: string;
}

export interface UserProfile {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  department?: string;
  position?: string;
  profileImageUrl?: string;
}

export interface UserSession {
  userId: string;
  username: string;
  role?: UserRole;
  permissions?: UserPermissions;
  token: string;
  expiresAt: string;
}

export interface UserModalProps {
  mode?: "create" | "edit"
  userData?: User
  trigger?: React.ReactNode
  onSuccess?: () => void
}

export interface UserFormProps {
  mode?: "create" | "edit"
  initialData?: User
  onSuccess?: () => void
}

export interface DeleteUserModalProps {
  userName: string
  onConfirm: () => void
  trigger?: React.ReactNode
}




export interface ILoginResponse {
    /**
     * The username of the user
     */
    userName: string;

    /**
     * The security access token to grant access to secured resources
     */
    accessToken:string;

    /**
     * Token to generate a new token when the access token expires 
     */
    refreshToken:string;

    /**
     * The date on which the access token is going to expire
     */
    expiryDate: string;

    /**
     * The user object that contains all the users information
     */
    user: User;
}