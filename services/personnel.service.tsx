"use client";

import { Personnel, PersonnelFormData, WeaponAssignment } from "@/types/personnel";
import { Weapon } from "@/types/weapon";
import { db, dbOperations } from "@/sample-db/db";

// This is a service for demonstration with database integration
// In a real app, this would make API calls to a backend service

export const PersonnelService = {
  // Get all personnel
  getAll: async (): Promise<Personnel[]> => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500));
    return db.personnel as Personnel[];
  },

  // Get personnel by ID
  getById: async (id: string): Promise<Personnel | null> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const personnel = db.personnel as Personnel[];
    const found = personnel.find(p => p.id === id);
    return found ? { ...found } : null;
  },

  // Create new personnel
  create: async (data: PersonnelFormData): Promise<Personnel> => {
    await new Promise(resolve => setTimeout(resolve, 800));
    const newPersonnel = {
      ...data,
      createdBy: "Current User",
      createdDate: new Date().toISOString(),
      modifiedBy: "Current User",
      modifiedDate: new Date().toISOString(),
      assignedWeapons: []
    };
    const savedPersonnel = dbOperations.addItem('personnel', newPersonnel);
    return savedPersonnel as Personnel;
  },

  // Update personnel
  update: async (id: string, data: Partial<PersonnelFormData>): Promise<Personnel | null> => {
    await new Promise(resolve => setTimeout(resolve, 800));
    const personnel = db.personnel as Personnel[];
    const index = personnel.findIndex(p => p.id === id);
    if (index === -1) return null;
    
    personnel[index] = {
      ...personnel[index],
      ...data,
      modifiedBy: "Current User",
      modifiedDate: new Date().toISOString()
    };
    
    return { ...personnel[index] };
  },

  // Delete personnel
  delete: async (id: string): Promise<boolean> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const personnel = db.personnel as Personnel[];
    const index = personnel.findIndex(p => p.id === id);
    if (index === -1) return false;
    
    personnel.splice(index, 1);
    return true;
  },

  // Get available weapons (not assigned)
  getAvailableWeapons: async (): Promise<Weapon[]> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const personnel = db.personnel as Personnel[];
    const weapons = db.weapons as Weapon[];
    
    // Get all assigned weapon IDs
    const assignedWeaponIds = personnel
      .flatMap(p => p.assignedWeapons || [])
      .filter((wa: WeaponAssignment) => wa.status === "assigned")
      .map((wa: WeaponAssignment) => wa.weaponId);
    
    // Return weapons not in the assigned list
    return weapons.filter(w => w.id && !assignedWeaponIds.includes(w.id));
  },

  // Assign weapon to personnel
  assignWeapon: async (
    personnelId: string, 
    weaponId: string, 
    assignedBy: string,
    notes?: string
  ): Promise<WeaponAssignment | null> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const personnel = db.personnel as Personnel[];
    const personnelIndex = personnel.findIndex(p => p.id === personnelId);
    if (personnelIndex === -1) return null;
    
    // Check if weapon exists and is available
    const weapons = db.weapons as Weapon[];
    const weapon = weapons.find(w => w.id === weaponId);
    if (!weapon) return null;
    
    const newAssignment: WeaponAssignment = {
      weaponId,
      weapon,
      assignedDate: new Date().toISOString(),
      assignedBy,
      status: "assigned",
      notes
    };
    
    if (!personnel[personnelIndex].assignedWeapons) {
      personnel[personnelIndex].assignedWeapons = [];
    }
    
    personnel[personnelIndex].assignedWeapons!.push(newAssignment);
    personnel[personnelIndex].modifiedBy = "Current User";
    personnel[personnelIndex].modifiedDate = new Date().toISOString();
    
    return { ...newAssignment };
  },

  // Return weapon from personnel
  returnWeapon: async (
    personnelId: string,
    weaponId: string,
    returnedBy: string,
    notes?: string
  ): Promise<WeaponAssignment | null> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const personnel = db.personnel as Personnel[];
    const personnelIndex = personnel.findIndex(p => p.id === personnelId);
    if (personnelIndex === -1) return null;
    
    const assignmentIndex = personnel[personnelIndex].assignedWeapons?.findIndex(
      wa => wa.weaponId === weaponId && wa.status === "assigned"
    );
    
    if (assignmentIndex === undefined || assignmentIndex === -1) return null;
    
    if (personnel[personnelIndex].assignedWeapons) {
      const assignment = personnel[personnelIndex].assignedWeapons![assignmentIndex];
      assignment.status = "returned";
      assignment.returnDate = new Date().toISOString();
      assignment.returnedBy = returnedBy;
      if (notes) assignment.notes = (assignment.notes ? assignment.notes + " | " : "") + notes;
      
      personnel[personnelIndex].modifiedBy = "Current User";
      personnel[personnelIndex].modifiedDate = new Date().toISOString();
      return { ...assignment };
    }
    
    return null;
  },

  // Get assigned weapons for a personnel
  getAssignedWeapons: async (personnelId: string): Promise<WeaponAssignment[]> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const personnel = db.personnel as Personnel[];
    const foundPersonnel = personnel.find(p => p.id === personnelId);
    if (!foundPersonnel || !foundPersonnel.assignedWeapons) return [];
    
    const weapons = db.weapons as Weapon[];
    return foundPersonnel.assignedWeapons
      .filter((wa: WeaponAssignment) => wa.status === "assigned")
      .map((wa: WeaponAssignment) => ({
        ...wa,
        weapon: weapons.find(w => w.id === wa.weaponId)
      }));
  }
};
