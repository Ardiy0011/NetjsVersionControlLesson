import { Weapon } from "./weapon";

export interface WeaponLocation {
  id: string;
  weaponId: string;
  weapon?: Weapon;
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
  reportedBy: string;
  notes?: string;
  status: "active" | "inactive";
}

export interface WeaponLocationSearchParams {
  serialNumber?: string;
  startDate?: string;
  endDate?: string;
  status?: "active" | "inactive";
}
