import { Manufacturer } from "@/types/manufacturer";

// Mock manufacturers data
const manufacturers: Manufacturer[] = [
  {
    id: "1",
    name: "Colt Defense",
    description: "American firearms manufacturer",
    code: "COLT",
    country: "United States",
    website: "https://www.colt.com",
    contactEmail: "info@colt.com",
    contactPhone: "555-123-4567",
    isActive: true,
    createdBy: "system",
    createdDate: "2025-01-01"
  },
  {
    id: "2",
    name: "Heckler & Koch",
    description: "German defense manufacturer",
    code: "HK",
    country: "Germany",
    website: "https://www.heckler-koch.com",
    contactEmail: "info@heckler-koch.de",
    contactPhone: "555-234-5678",
    isActive: true,
    createdBy: "system",
    createdDate: "2025-01-01"
  },
  {
    id: "3",
    name: "Glock",
    description: "Austrian weapons manufacturer",
    code: "GLOCK",
    country: "Austria",
    website: "https://www.glock.com",
    contactEmail: "info@glock.at",
    contactPhone: "555-345-6789",
    isActive: true,
    createdBy: "system",
    createdDate: "2025-01-01"
  },
  {
    id: "4",
    name: "Remington",
    description: "American firearms manufacturer",
    code: "REM",
    country: "United States",
    website: "https://www.remington.com",
    contactEmail: "info@remington.com",
    contactPhone: "555-456-7890",
    isActive: true,
    createdBy: "system",
    createdDate: "2025-01-01"
  }
];

// Service functions for manufacturer management
export const manufacturerService = {
  getAll: async (): Promise<{ data: Manufacturer[], total: number }> => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));
    return { data: manufacturers, total: manufacturers.length };
  },

  getById: async (id: number | string): Promise<Manufacturer | undefined> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return manufacturers.find(m => m.id === String(id));
  },

  create: async (data: Partial<Manufacturer>): Promise<Manufacturer> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const newManufacturer: Manufacturer = {
      id: String(Math.max(...manufacturers.map(m => Number(m.id)), 0) + 1),
      name: data.name || "",
      description: data.description,
      code: data.code,
      country: data.country,
      website: data.website,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      isActive: data.isActive ?? true,
      createdBy: "system",
      createdDate: new Date().toISOString().split('T')[0]
    };
    manufacturers.push(newManufacturer);
    return newManufacturer;
  },

  update: async (id: number | string, data: Partial<Manufacturer>): Promise<Manufacturer> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const index = manufacturers.findIndex(m => m.id === String(id));
    if (index !== -1) {
      const updatedManufacturer = { ...manufacturers[index], ...data };
      manufacturers[index] = updatedManufacturer;
      return updatedManufacturer;
    }
    throw new Error("Manufacturer not found");
  },

  delete: async (id: number | string): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const index = manufacturers.findIndex(m => m.id === String(id));
    if (index !== -1) {
      manufacturers.splice(index, 1);
    } else {
      throw new Error("Manufacturer not found");
    }
  }
};
