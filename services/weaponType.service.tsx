import { WeaponType } from "@/types/weaponType";

// Mock weapon types data
const weaponTypes: WeaponType[] = [
  {
    id: "1",
    name: "Pistol",
    description: "A handgun designed to be operated with one hand",
    code: "PST",
    isActive: true,
    createdBy: "system",
    createdDate: "2025-01-01"
  },
  {
    id: "2",
    name: "Rifle",
    description: "A long-barreled firearm designed for accurate shooting",
    code: "RFL",
    isActive: true,
    createdBy: "system",
    createdDate: "2025-01-01"
  },
  {
    id: "3",
    name: "Shotgun",
    description: "A firearm designed to be fired from the shoulder",
    code: "SHG",
    isActive: true,
    createdBy: "system",
    createdDate: "2025-01-01"
  },
  {
    id: "4",
    name: "Submachine Gun",
    description: "A magazine-fed, automatic carbine",
    code: "SMG",
    isActive: true,
    createdBy: "system",
    createdDate: "2025-01-01"
  },
  {
    id: "5",
    name: "Machine Gun",
    description: "A fully automatic mounted or portable firearm",
    code: "MG",
    isActive: false,
    createdBy: "system",
    createdDate: "2025-01-01"
  }
];

// Service functions for weapon types management
export const weaponTypeService = {
  getAll: async (): Promise<{ data: WeaponType[], total: number }> => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));
    return { data: weaponTypes, total: weaponTypes.length };
  },

  getById: async (id: number | string): Promise<WeaponType | undefined> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return weaponTypes.find(type => type.id === String(id));
  },

  create: async (data: Partial<WeaponType>): Promise<WeaponType> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const newType: WeaponType = {
      id: String(Math.max(...weaponTypes.map(t => Number(t.id)), 0) + 1),
      name: data.name || "",
      description: data.description,
      code: data.code,
      isActive: data.isActive ?? true,
      createdBy: "system",
      createdDate: new Date().toISOString().split('T')[0]
    };
    weaponTypes.push(newType);
    return newType;
  },

  update: async (id: number | string, data: Partial<WeaponType>): Promise<WeaponType> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const index = weaponTypes.findIndex(t => t.id === String(id));
    if (index !== -1) {
      const updatedType = { ...weaponTypes[index], ...data };
      weaponTypes[index] = updatedType;
      return updatedType;
    }
    throw new Error("Weapon type not found");
  },

  delete: async (id: number | string): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const index = weaponTypes.findIndex(t => t.id === String(id));
    if (index !== -1) {
      weaponTypes.splice(index, 1);
    } else {
      throw new Error("Weapon type not found");
    }
  }
};
