"use client";

import { Weapon } from "@/types/weapon";
import { WeaponLocation, WeaponLocationSearchParams } from "@/types/weapon-location";

// Mock data for weapon locations with coordinates
const mockWeapons: Weapon[] = [
  {
    id: "1",
    serialNumber: "WPN001",
    type: "Pistol",
    model: "M9",
    manufacturer: "Beretta",
    status: "active",
    location: "Ghana Police HQ Accra",
    lastInspection: "2023-05-10",
    createdBy: "System",
    createdDate: new Date().toISOString(),
    modifiedBy: "System",
    modifiedDate: new Date().toISOString(),
  },
  {
    id: "2",
    serialNumber: "WPN002",
    type: "Rifle",
    model: "AR-15",
    manufacturer: "Colt",
    status: "active",
    location: "Ghana Armed Forces Kumasi",
    lastInspection: "2023-06-15",
    createdBy: "System",
    createdDate: new Date().toISOString(),
    modifiedBy: "System",
    modifiedDate: new Date().toISOString(),
  },
  {
    id: "3",
    serialNumber: "WPN003",
    type: "Shotgun",
    model: "M870",
    manufacturer: "Remington",
    status: "active",
    location: "Northern Command Tamale",
    lastInspection: "2023-07-22",
    createdBy: "System",
    createdDate: new Date().toISOString(),
    modifiedBy: "System",
    modifiedDate: new Date().toISOString(),
  },
  {
    id: "4",
    serialNumber: "WPN004",
    type: "Sniper Rifle",
    model: "M24",
    manufacturer: "Remington",
    status: "active",
    location: "Coast Guard Cape Coast",
    lastInspection: "2023-08-05",
    createdBy: "System",
    createdDate: new Date().toISOString(),
    modifiedBy: "System",
    modifiedDate: new Date().toISOString(),
  },
  {
    id: "5",
    serialNumber: "WPN005",
    type: "SMG",
    model: "MP5",
    manufacturer: "Heckler & Koch",
    status: "active",
    location: "Special Forces Koforidua",
    lastInspection: "2023-08-12",
    createdBy: "System",
    createdDate: new Date().toISOString(),
    modifiedBy: "System",
    modifiedDate: new Date().toISOString(),
  }
];

// Create random timestamp within the last 30 days
const getRandomTimestamp = () => {
  const now = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(now.getDate() - 30);
  
  const randomTime = new Date(
    thirtyDaysAgo.getTime() + Math.random() * (now.getTime() - thirtyDaysAgo.getTime())
  );
  
  return randomTime.toISOString();
};

// Generate mock location data for each weapon (multiple locations per weapon)
const generateMockLocationData = (): WeaponLocation[] => {
  const locations: WeaponLocation[] = [];
  const personnel = ["Kwame Mensah", "Ama Owusu", "Kofi Adu", "Abena Boateng", "Kwesi Nkrumah", "Akua Asante"];
  
  // City coordinates (approximate) for different locations in Ghana
  const cityCoordinates = [
    { name: "Accra", lat: 5.6037, lng: -0.1870 },
    { name: "Kumasi", lat: 6.6885, lng: -1.6244 },
    { name: "Tamale", lat: 9.4075, lng: -0.8533 },
    { name: "Cape Coast", lat: 5.1053, lng: -1.2466 },
    { name: "Sekondi-Takoradi", lat: 4.9156, lng: -1.7331 },
    { name: "Sunyani", lat: 7.3349, lng: -2.3268 },
    { name: "Ho", lat: 6.6019, lng: 0.4713 },
    { name: "Koforidua", lat: 6.0946, lng: -0.2598 },
    { name: "Wa", lat: 10.0601, lng: -2.5099 },
    { name: "Bolgatanga", lat: 10.7856, lng: -0.8510 }
  ];
  
  let locationId = 1;
  
  // For each weapon, create 3-7 location records
  mockWeapons.forEach(weapon => {
    // Choose a random city as the "base" for this weapon
    const baseCity = cityCoordinates[Math.floor(Math.random() * cityCoordinates.length)];
    
    // Generate 3-7 locations
    const numLocations = 3 + Math.floor(Math.random() * 5);
    
    for (let i = 0; i < numLocations; i++) {
      // Add some random variation to the base coordinates (within ~10km)
      const latVariation = (Math.random() - 0.5) * 0.1;
      const lngVariation = (Math.random() - 0.5) * 0.1;
      
      locations.push({
        id: `loc${locationId++}`,
        weaponId: weapon.id || "",
        weapon: weapon,
        latitude: baseCity.lat + latVariation,
        longitude: baseCity.lng + lngVariation,
        accuracy: Math.floor(Math.random() * 100) + 5, // 5-105 meters accuracy
        timestamp: getRandomTimestamp(),
        reportedBy: personnel[Math.floor(Math.random() * personnel.length)],
        notes: Math.random() > 0.7 ? `Routine check at ${baseCity.name} security checkpoint` : undefined,
        status: "active"
      });
    }
  });
  
  // Sort by timestamp descending
  return locations.sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
};

// Create the mock data
const mockLocations = generateMockLocationData();

export const WeaponLocationService = {
  // Get all weapon locations
  getAll: async (): Promise<WeaponLocation[]> => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500));
    return [...mockLocations];
  },
  
  // Get locations for a specific weapon by ID
  getByWeaponId: async (weaponId: string): Promise<WeaponLocation[]> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockLocations.filter(loc => loc.weaponId === weaponId);
  },
  
  // Get locations for a specific weapon by serial number
  getBySerialNumber: async (serialNumber: string): Promise<WeaponLocation[]> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const weapon = mockWeapons.find(w => w.serialNumber.toLowerCase() === serialNumber.toLowerCase());
    if (!weapon || !weapon.id) return [];
    return mockLocations.filter(loc => loc.weaponId === weapon.id);
  },
  
  // Search locations with various filters
  search: async (params: WeaponLocationSearchParams): Promise<WeaponLocation[]> => {
    await new Promise(resolve => setTimeout(resolve, 600));
    
    let results = [...mockLocations];
    
    // Filter by weapon serial number if provided
    if (params.serialNumber) {
      const weapon = mockWeapons.find(w => 
        w.serialNumber.toLowerCase().includes(params.serialNumber!.toLowerCase())
      );
      if (weapon && weapon.id) {
        results = results.filter(loc => loc.weaponId === weapon.id);
      } else {
        return []; // No matching weapon found
      }
    }
    
    // Filter by date range if provided
    if (params.startDate) {
      const startDate = new Date(params.startDate).getTime();
      results = results.filter(loc => new Date(loc.timestamp).getTime() >= startDate);
    }
    
    if (params.endDate) {
      const endDate = new Date(params.endDate).getTime();
      results = results.filter(loc => new Date(loc.timestamp).getTime() <= endDate);
    }
    
    // Filter by status if provided
    if (params.status) {
      results = results.filter(loc => loc.status === params.status);
    }
    
    return results;
  },
  
  // Log a new weapon location
  logLocation: async (location: Omit<WeaponLocation, 'id'>): Promise<WeaponLocation> => {
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const newLocation: WeaponLocation = {
      id: `loc${mockLocations.length + 1}`,
      ...location,
    };
    
    mockLocations.unshift(newLocation); // Add to the beginning (most recent)
    
    return newLocation;
  },

  // Get all weapons for dropdown selection
  getAllWeapons: async (): Promise<Weapon[]> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return [...mockWeapons];
  },
};
