import { useNotifications } from "@/config/hooks/notification.hooks";
import { User, UserCredentials, UserProfile, UserPermissions, UserSession } from "@/types/user";
import { http } from "@/lib/http-client";
import { SUB as SUB_PROXY } from "@/services/service";

const controller = SUB_PROXY;

// Original API hooks
export const useGetUsers = () => {
    return http.useGet(`${controller}api/user`, useNotifications());
}

export const useSearchUsers = () => {
    return http.useDelayedGet<User[]>(`${controller}api/user`, useNotifications());
}

export const useGetUserById = (userId: string) => {
    return http.useDelayedGet(`${controller}api/user/${userId}`, useNotifications());
}

export const useCreateUser = () => {
    return http.usePost(`${controller}api/user`, useNotifications());
}

export const useUpdateUser = () => {
    return http.usePut(`${controller}api/user`, useNotifications());
}

export const useDeleteUser = () => {
    return http.useDelete(`${controller}api/user`, useNotifications());
}

// Mock user data for enhanced functionality
const mockUsers: User[] = [
  {
    id: "1",
    firstName: "Admin",
    lastName: "User",
    userName: "admin",
    email: "admin@armory.com",
    password: "admin123", // In a real app, this would be hashed
    gender: "Other",
    phoneNumber: "+1-555-123-4567",
    createdBy: "system",
    createdDate: new Date().toISOString(),
    modifiedBy: "system",
    modifiedDate: new Date().toISOString(),
   // isDeleted: false,
    redirect: "/dashboard",
    isAdmin: true,
    twoFactorEnabled: true,
    role: "admin",
    permissions: {
      canCreateWeapons: true,
      canEditWeapons: true,
      canDeleteWeapons: true,
      canAssignWeapons: true,
      canViewSensitiveInfo: true,
      canManageUsers: true,
      canExportData: true,
      canAccessReports: true,
      canViewGeoTracking: true
    },
    department: "IT Administration",
    position: "System Administrator",
    lastLogin: new Date().toISOString(),
    failedLoginAttempts: 0,
    accountLocked: false,
    profileImageUrl: "/avatars/admin.jpg",
    extenstion1: "",
    extenstion2: "",
    extenstion3: "",
    extenstion4: "",
    extenstion5: ""
  },
  {
    id: "2",
    firstName: "Armory",
    lastName: "Supervisor",
    userName: "supervisor",
    email: "supervisor@armory.com",
    password: "super123", // In a real app, this would be hashed
    gender: "Male",
    phoneNumber: "+1-555-987-6543",
    createdBy: "admin",
    createdDate: new Date().toISOString(),
    modifiedBy: "admin",
    modifiedDate: new Date().toISOString(),
    //isDeleted: false,
    redirect: "/weapon",
    isAdmin: false,
    twoFactorEnabled: true,
    role: "supervisor",
    permissions: {
      canCreateWeapons: true,
      canEditWeapons: true,
      canDeleteWeapons: false,
      canAssignWeapons: true,
      canViewSensitiveInfo: true,
      canManageUsers: false,
      canExportData: true,
      canAccessReports: true,
      canViewGeoTracking: true
    },
    department: "Armory Management",
    position: "Supervisor",
    lastLogin: new Date().toISOString(),
    failedLoginAttempts: 0,
    accountLocked: false,
    profileImageUrl: "/avatars/supervisor.jpg",
    extenstion1: "",
    extenstion2: "",
    extenstion3: "",
    extenstion4: "",
    extenstion5: ""
  }
];

// Enhanced user service with authentication functionality
class UserAuthService {
  private users: User[] = [...mockUsers];
  private currentUser: User | null = null;
  private currentSession: UserSession | null = null;

  constructor() {
    // Initialize with admin user in development
    if (process.env.NODE_ENV === 'development') {
      this.currentUser = this.users.find(user => user.userName === 'admin') || null;
      if (this.currentUser && this.currentUser.id) {
        this.currentSession = {
          userId: this.currentUser.id,
          username: this.currentUser.userName,
          role: this.currentUser.role,
          permissions: this.currentUser.permissions,
          token: 'mock-jwt-token-for-development-only',
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
        };
      }
    }
  }

  // Authentication methods
  async login(credentials: UserCredentials): Promise<User | null> {
    // This is a mock implementation - in a real app, you'd verify credentials against a backend
    const user = this.users.find(u => u.userName === credentials.username);
    
    if (!user) return null;
    if (user.accountLocked) return null;
    
    // In a real implementation, you'd use proper password verification
    const passwordMatches = credentials.password === user.password;
    
    if (!passwordMatches) {
      // Update failed login attempts
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if ((user.failedLoginAttempts || 0) >= 5) {
        user.accountLocked = true;
      }
      return null;
    }
    
    // Reset failed attempts on successful login
    user.failedLoginAttempts = 0;
    user.lastLogin = new Date().toISOString();
    
    this.currentUser = user;
    if (user.id) {
      this.currentSession = {
        userId: user.id,
        username: user.userName,
        role: user.role,
        permissions: user.permissions,
        token: `mock-jwt-token-${user.id}-${Date.now()}`,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };
    }
    
    return user;
  }
  
  logout(): void {
    this.currentUser = null;
    this.currentSession = null;
  }
  
  getCurrentUser(): User | null {
    return this.currentUser;
  }
  
  getSession(): UserSession | null {
    return this.currentSession;
  }
  
  isAuthenticated(): boolean {
    return !!this.currentUser && !!this.currentSession;
  }
  
  hasPermission(permission: keyof UserPermissions): boolean {
    if (!this.currentUser || !this.currentUser.permissions) return false;
    return this.currentUser.permissions[permission] || false;
  }
  
  getUserProfile(userId: string): UserProfile | null {
    const user = this.users.find(u => u.id === userId);
    if (!user || !user.id) return null;
    
    return {
      id: user.id,
      username: user.userName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      department: user.department,
      position: user.position,
      profileImageUrl: user.profileImageUrl
    };
  }
  
  getCurrentUserProfile(): UserProfile | null {
    if (!this.currentUser || !this.currentUser.id) return null;
    return this.getUserProfile(this.currentUser.id);
  }
}

export const userAuthService = new UserAuthService();
