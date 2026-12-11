// Dummy API service to simulate local API calls using the sample-db
import { db, dbOperations } from '../sample-db/db';
import { Weapon } from '@/types/weapon';
import { Personnel } from '@/types/personnel';

// For API operations, we use the WeaponMovement interface, but our mock DB uses a different structure
// This is a common scenario when the frontend and backend models differ slightly
import { WeaponMovement } from '@/types/weapon-movement';

// Type guard to check if a value is a Date
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isDate(date: any): date is Date {
  return date instanceof Date;
}

// Internal type matching the DB structure
interface DBWeaponMovement {
  id: number;
  weaponId: string;
  fromLocation: string;
  toLocation: string;
  movedBy: string;
  moveDate: string;
  notes: string;
  createdBy: string;
  createdDate: string;
}

export const dummyApi = {
  getCountries: () => Promise.resolve(db.countries),
  getCountryById: (id: number) => Promise.resolve(db.countries.find(c => c.id === id)),
  getRegions: () => Promise.resolve(db.regions),
  getUsers: () => Promise.resolve(db.users),
  getCategories: () => Promise.resolve(db.categories),
  getCurrencies: () => Promise.resolve(db.currencies),
  getWeapons: () => Promise.resolve(db.weapons),
  getWeaponById: (id: string) => Promise.resolve(db.weapons.find(w => w.id === id)),
  getWeaponMovementsByWeaponId: (weaponId: string) => 
    Promise.resolve(db.movements.filter(m => m.weaponId === weaponId)),
    
  // Create a new weapon movement
  createWeaponMovement: (movement: Omit<WeaponMovement, 'id'> & { moveDate: string | Date }) => {
    // Generate a new ID - the DB uses number IDs but our API interface uses strings
    const newId = db.movements.length + 1;
    
    // Convert from API model to DB model
    const dbMovement: DBWeaponMovement = { 
      id: newId,
      weaponId: movement.weaponId,
      fromLocation: movement.fromLocation,
      toLocation: movement.toLocation,
      movedBy: movement.movedBy,
      // Handle both string and Date types for moveDate
      moveDate: isDate(movement.moveDate)
        ? movement.moveDate.toISOString().split('T')[0] 
        : String(movement.moveDate),
      notes: movement.notes,
      createdBy: 'user',
      createdDate: new Date().toISOString().split('T')[0]
    };
    
    // Add to the mock database
    db.movements.push(dbMovement);
    
    // Update the weapon's current location
    const weaponIndex = db.weapons.findIndex(w => w.id === movement.weaponId);
    if (weaponIndex !== -1) {
      db.weapons[weaponIndex].location = movement.toLocation;
    }
    
    // Convert back to API model before returning
    const apiMovement: WeaponMovement = {
      id: String(dbMovement.id),
      weaponId: dbMovement.weaponId,
      fromLocation: dbMovement.fromLocation,
      toLocation: dbMovement.toLocation,
      movedBy: dbMovement.movedBy,
      moveDate: dbMovement.moveDate,
      notes: dbMovement.notes,
      createdBy: movement.createdBy,
      createdDate: movement.createdDate,
      modifiedBy: movement.modifiedBy,
      modifiedDate: movement.modifiedDate
    };
    
    return Promise.resolve(apiMovement);
  },
  
  // Update an existing weapon movement
  updateWeaponMovement: (movement: WeaponMovement & { moveDate: string | Date }) => {
    // Find the movement in the mock database - convert string ID to number
    const movementId = parseInt(movement.id, 10);
    const index = db.movements.findIndex(m => m.id === movementId);
    
    if (index === -1) {
      return Promise.reject(new Error('Movement not found'));
    }
    
    // Update in the mock database
    const dbMovement: DBWeaponMovement = {
      id: movementId,
      weaponId: movement.weaponId,
      fromLocation: movement.fromLocation,
      toLocation: movement.toLocation,
      movedBy: movement.movedBy,
      // Handle both string and Date types for moveDate
      moveDate: isDate(movement.moveDate)
        ? movement.moveDate.toISOString().split('T')[0] 
        : String(movement.moveDate),
      notes: movement.notes,
      createdBy: db.movements[index].createdBy,
      createdDate: db.movements[index].createdDate
    };
    
    db.movements[index] = dbMovement;
    
    // If this is the most recent movement for this weapon, update the weapon's location
    const latestMovement = db.movements
      .filter(m => m.weaponId === movement.weaponId)
      .sort((a, b) => new Date(b.moveDate).getTime() - new Date(a.moveDate).getTime())[0];
      
    if (latestMovement && latestMovement.id === movementId) {
      const weaponIndex = db.weapons.findIndex(w => w.id === movement.weaponId);
      if (weaponIndex !== -1) {
        db.weapons[weaponIndex].location = movement.toLocation;
      }
    }
    
    // Convert back to API model before returning
    const apiMovement: WeaponMovement = {
      id: String(dbMovement.id),
      weaponId: dbMovement.weaponId,
      fromLocation: dbMovement.fromLocation,
      toLocation: dbMovement.toLocation,
      movedBy: dbMovement.movedBy,
      moveDate: dbMovement.moveDate,
      notes: dbMovement.notes,
      createdBy: movement.createdBy,
      createdDate: movement.createdDate,
      modifiedBy: movement.modifiedBy,
      modifiedDate: movement.modifiedDate
    };
    
    return Promise.resolve(apiMovement);
  },

  // Weapon CRUD operations
  createWeapon: (weaponData: Omit<Weapon, 'id'>) => {
    const newWeapon = {
      ...weaponData,
      createdBy: weaponData.createdBy || 'system',
      createdDate: weaponData.createdDate || new Date().toISOString().split('T')[0]
    };
    
    const savedWeapon = dbOperations.addItem('weapons', newWeapon);
    return Promise.resolve(savedWeapon);
  },

  updateWeapon: (id: string, weaponData: Partial<Weapon>) => {
    const weapons = db.weapons as Array<Record<string, unknown>>;
    const index = weapons.findIndex(w => w.id === id);
    if (index === -1) {
      return Promise.reject(new Error('Weapon not found'));
    }
    
    weapons[index] = {
      ...weapons[index],
      ...weaponData,
      modifiedDate: new Date().toISOString().split('T')[0]
    };
    
    return Promise.resolve(weapons[index]);
  },

  deleteWeapon: (id: string) => {
    const weapons = db.weapons as Array<Record<string, unknown>>;
    const index = weapons.findIndex(w => w.id === id);
    if (index === -1) {
      return Promise.reject(new Error('Weapon not found'));
    }
    
    weapons.splice(index, 1);
    return Promise.resolve();
  },

  // Personnel CRUD operations
  getPersonnel: () => Promise.resolve(db.personnel),
  getPersonnelById: (id: string) => Promise.resolve((db.personnel as Personnel[]).find(p => p.id === id)),
  
  createPersonnel: (personnelData: Omit<Personnel, 'id'>) => {
    const newPersonnel = {
      ...personnelData,
      createdBy: personnelData.createdBy || 'system',
      createdDate: personnelData.createdDate || new Date().toISOString()
    };
    
    const savedPersonnel = dbOperations.addItem('personnel', newPersonnel);
    return Promise.resolve(savedPersonnel);
  },

  updatePersonnel: (id: string, personnelData: Partial<Personnel>) => {
    const personnel = db.personnel as Array<Record<string, unknown>>;
    const index = personnel.findIndex(p => p.id === id);
    if (index === -1) {
      return Promise.reject(new Error('Personnel not found'));
    }
    
    personnel[index] = {
      ...personnel[index],
      ...personnelData,
      modifiedDate: new Date().toISOString()
    };
    
    return Promise.resolve(personnel[index]);
  },

  deletePersonnel: (id: string) => {
    const personnel = db.personnel as Array<Record<string, unknown>>;
    const index = personnel.findIndex(p => p.id === id);
    if (index === -1) {
      return Promise.reject(new Error('Personnel not found'));
    }
    
    personnel.splice(index, 1);
    return Promise.resolve();
  },

  getWeaponInspectionsByWeaponId: (weaponId: string) => {
    // Since we don't have inspections in the db, we'll generate mock data
    // In a real app, you would fetch from db: Promise.resolve(db.inspections.filter(i => i.weaponId === weaponId))
    const today = new Date();
    return Promise.resolve(
      Array.from({ length: 8 }, (_, i) => ({
        id: `insp-${i}-${weaponId}`,
        weaponId,
        date: new Date(today.getTime() - i * 30 * 24 * 60 * 60 * 1000),
        inspectorName: `Inspector ${['Jones', 'Smith', 'Johnson', 'Williams'][i % 4]}`,
        inspectionType: ['routine', 'maintenance', 'safety', 'certification'][i % 4],
        result: ['pass', 'pass', 'fail', 'pending'][i % 4],
        notes: i % 2 === 0 ? `Regular inspection ${i} for weapon ${weaponId.substring(0,5)}` : undefined,
        nextInspectionDue: new Date(today.getTime() + (i + 1) * 90 * 24 * 60 * 60 * 1000),
        issues: i % 3 === 0 ? [`Issue ${i}-1`, `Issue ${i}-2`] : [],
        actionItems: i % 4 === 0 ? [`Action ${i}-1`] : []
      }))
    );
  },
  // Add more as needed
};
