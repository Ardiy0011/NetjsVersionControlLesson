// Sample in-memory database with dummy data for local API calls

// Database handler with support for collection POST operations
export const db = {
  // Collections
  countries: [
    {
      id: 1,
      name: 'Country A',
      code: 'CA',
      description: 'Sample country A',
      currencyId: '1',
      createdBy: 'system',
      createdDate: '2025-01-01',
    },
    {
      id: 2,
      name: 'Country B',
      code: 'CB',
      description: 'Sample country B',
      currencyId: '2',
      createdBy: 'system',
      createdDate: '2025-01-02',
    },
  ],
  regions: [
    { id: 1, name: 'Region X', countryId: 1 },
    { id: 2, name: 'Region Y', countryId: 2 },
  ],
  users: [
    { id: 1, name: 'Alice', email: 'alice@example.com' },
    { id: 2, name: 'Bob', email: 'bob@example.com' },
  ],
  categories: [
    { id: 1, name: 'Category 1' },
    { id: 2, name: 'Category 2' },
  ],
  currencies: [
    { id: 1, code: 'USD', name: 'US Dollar' },
    { id: 2, code: 'EUR', name: 'Euro' },
  ],
  weapons: [
    { 
      id: "WPN-001", 
      serialNumber: "SN-123456", 
      type: "Rifle", 
      model: "M4A1", 
      manufacturer: "Colt",
      status: "active", 
      location: "HQ", 
      lastInspection: "2025-07-01",
      createdBy: "system",
      createdDate: "2025-01-01"
    },
    { 
      id: "WPN-002", 
      serialNumber: "SN-654321", 
      type: "Handgun", 
      model: "Glock 17", 
      manufacturer: "Glock",
      status: "maintenance", 
      location: "Workshop", 
      lastInspection: "2025-06-15",
      createdBy: "system",
      createdDate: "2025-01-02"
    },
    { 
      id: "WPN-003", 
      serialNumber: "SN-789012", 
      type: "Shotgun", 
      model: "Remington 870", 
      manufacturer: "Remington",
      status: "active", 
      location: "HQ", 
      lastInspection: "2025-07-10",
      createdBy: "system",
      createdDate: "2025-01-03"
    },
    {
      id: "WPN-004",
      serialNumber: "SN-345678",
      type: "Submachine Gun",
      model: "MP5",
      manufacturer: "Heckler & Koch",
      status: "active",
      location: "Armory",
      lastInspection: "2025-07-15",
      createdBy: "system",
      createdDate: "2025-01-04"
    },
    {
      id: "WPN-005",
      serialNumber: "SN-987654",
      type: "Assault Rifle",
      model: "AK-47",
      manufacturer: "Kalashnikov",
      status: "active",
      location: "Field",
      lastInspection: "2025-07-20",
      createdBy: "system",
      createdDate: "2025-01-05"
    },
    {
      id: "WPN-006",
      serialNumber: "SN-111111",
      type: "Sniper Rifle",
      model: "AWM",
      manufacturer: "Accuracy International",
      status: "active",
      location: "Field",
      lastInspection: "2025-07-25",
      createdBy: "system",
      createdDate: "2025-01-06"
    }
  ],
  movements:[
    {
      id: 1,
      weaponId: "WPN-001",
      fromLocation: "HQ",
      toLocation: "Field",
      movedBy: "Alice",
      moveDate: "2025-07-05",
      notes: "Deployed for training exercise",
      createdBy: "system",
      createdDate: "2025-07-05"
    },
    {
      id: 2,
      weaponId: "WPN-001",
      fromLocation: "Field",
      toLocation: "Armory",
      movedBy: "John",
      moveDate: "2025-07-12",
      notes: "Returned from field for maintenance check",
      createdBy: "system",
      createdDate: "2025-07-12"
    },
    {
      id: 3,
      weaponId: "WPN-001",
      fromLocation: "Armory",
      toLocation: "HQ",
      movedBy: "Sarah",
      moveDate: "2025-07-15",
      notes: "Maintenance complete, returned to headquarters",
      createdBy: "system",
      createdDate: "2025-07-15"
    },
    {
      id: 4,
      weaponId: "WPN-002",
      fromLocation: "Workshop",
      toLocation: "HQ",
      movedBy: "Bob",
      moveDate: "2025-07-10",
      notes: "Returned from maintenance",
      createdBy: "system",
      createdDate: "2025-07-10"
    },
    {
      id: 5,
      weaponId: "WPN-003",
      fromLocation: "HQ",
      toLocation: "Field",
      movedBy: "David",
      moveDate: "2025-07-08",
      notes: "Assigned for field operations",
      createdBy: "system",
      createdDate: "2025-07-08"
    },
    {
      id: 6,
      weaponId: "WPN-004",
      fromLocation: "Armory",
      toLocation: "Training Center",
      movedBy: "Michael",
      moveDate: "2025-07-03",
      notes: "Moved for training exercises",
      createdBy: "system",
      createdDate: "2025-07-03"
    },
    {
      id: 7,
      weaponId: "WPN-004",
      fromLocation: "Training Center",
      toLocation: "Armory",
      movedBy: "Michael",
      moveDate: "2025-07-09",
      notes: "Training complete, returned to storage",
      createdBy: "system",
      createdDate: "2025-07-09"
    }
  ],
  personnel: [
    {
      id: "1",
      firstName: "John",
      lastName: "Doe",
      employeeId: "EMP001",
      rank: "Sergeant",
      department: "Field Operations",
      joinDate: "2020-01-15",
      status: "active",
      contactNumber: "555-1234",
      email: "john.doe@example.com",
      createdBy: "System",
      createdDate: "2025-01-01",
      modifiedBy: "System",
      modifiedDate: "2025-01-01",
      assignedWeapons: []
    },
    {
      id: "2",
      firstName: "Jane",
      lastName: "Smith",
      employeeId: "EMP002",
      rank: "Lieutenant",
      department: "Intelligence",
      joinDate: "2018-06-10",
      status: "active",
      contactNumber: "555-5678",
      email: "jane.smith@example.com",
      createdBy: "System",
      createdDate: "2025-01-01",
      modifiedBy: "System",
      modifiedDate: "2025-01-01",
      assignedWeapons: []
    },
    {
      id: "3",
      firstName: "Michael",
      lastName: "Johnson",
      employeeId: "EMP003",
      rank: "Officer",
      department: "Security",
      joinDate: "2021-03-20",
      status: "active",
      contactNumber: "555-9012",
      email: "michael.johnson@example.com",
      createdBy: "System",
      createdDate: "2025-01-01",
      modifiedBy: "System",
      modifiedDate: "2025-01-01",
      assignedWeapons: []
    }
  ],
  incidents: [
    {
      id: 'INC-001',
      incidentNumber: 'INC-2025-001',
      title: 'Unauthorized Access Attempt',
      description: 'Security camera detected unauthorized person attempting to access restricted area',
      incidentType: 'security',
      severity: 'high',
      status: 'investigating',
      priority: 'high',
      incidentDate: '2025-08-20',
      incidentTime: '14:30',
      reportedDate: '2025-08-20',
      location: 'Main Entrance',
      exactLocation: 'Security Checkpoint A',
      reportedBy: 'Security Officer Johnson',
      involvedPersonnel: ['Unknown Individual'],
      witnesses: ['Officer Smith', 'Receptionist Adams'],
      injuriesReported: false,
      propertyDamage: false,
      weaponsInvolved: false,
      evidenceCollected: true,
      immediateActions: 'Security increased, area secured, video footage preserved',
      regulatoryReporting: true,
      createdBy: 'system',
      createdDate: '2025-08-20'
    },
    {
      id: 'INC-002',
      incidentNumber: 'INC-2025-002',
      title: 'Equipment Malfunction - Weapon Safety',
      description: 'Safety mechanism on service weapon failed during routine inspection',
      incidentType: 'weapon',
      severity: 'critical',
      status: 'resolved',
      priority: 'urgent',
      incidentDate: '2025-08-18',
      incidentTime: '09:15',
      reportedDate: '2025-08-18',
      location: 'Armory B',
      exactLocation: 'Inspection Station 2',
      reportedBy: 'Armorer Williams',
      involvedPersonnel: ['Officer Davis'],
      witnesses: ['Armorer Williams'],
      assignedInvestigator: 'Inspector Chen',
      injuriesReported: false,
      propertyDamage: false,
      weaponsInvolved: true,
      evidenceCollected: true,
      immediateActions: 'Weapon quarantined, safety inspection protocol initiated',
      regulatoryReporting: true,
      createdBy: 'system',
      createdDate: '2025-08-18'
    },
    {
      id: 'INC-003',
      incidentNumber: 'INC-2025-003',
      title: 'Minor Training Accident',
      description: 'Personnel slipped during training exercise, minor injury sustained',
      incidentType: 'safety',
      severity: 'low',
      status: 'closed',
      priority: 'normal',
      incidentDate: '2025-08-15',
      incidentTime: '16:45',
      reportedDate: '2025-08-15',
      location: 'Training Facility',
      exactLocation: 'Obstacle Course Section C',
      reportedBy: 'Trainer Martinez',
      involvedPersonnel: ['Trainee Robinson'],
      witnesses: ['Trainer Martinez', 'Trainee Smith'],
      injuriesReported: true,
      propertyDamage: false,
      weaponsInvolved: false,
      evidenceCollected: false,
      immediateActions: 'First aid administered, medical evaluation completed',
      regulatoryReporting: false,
      createdBy: 'system',
      createdDate: '2025-08-15'
    }
  ]

  // Add more dummy tables as needed
};

/**
 * Type definitions for database operations
 */
type DbItem = Record<string, unknown> & {
  id?: string | number;
  createdBy?: string;
  createdDate?: string;
};

type DbCollection = DbItem[];

/**
 * Helper functions for handling collection operations
 */
export const dbOperations = {
  /**
   * Add multiple items to a collection
   * @param collectionName The name of the collection to add items to
   * @param items Array of items to add
   * @returns The added items with generated IDs
   */
  addToCollection<T extends DbItem>(collectionName: keyof typeof db, items: T[]): T[] {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('Items must be an array with at least one item');
    }
    
    const collection = db[collectionName] as DbCollection;
    if (!collection) {
      throw new Error(`Collection ${collectionName} not found`);
    }
    
    // Generate IDs and add metadata for each item
    const timestamp = new Date().toISOString().split('T')[0];
    const processedItems = items.map((item, index) => {
      // Different ID generation based on collection type
      let id = item.id;
      if (!id) {
        if (typeof collection[0]?.id === 'number') {
          // For numeric IDs, find the highest ID and increment
          const maxId = Math.max(...collection.map(item => typeof item.id === 'number' ? item.id : 0));
          id = maxId + index + 1;
        } else if (typeof collection[0]?.id === 'string') {
          // For string IDs with a pattern like "WPN-001"
          const prefix = collectionName.toUpperCase().substring(0, 3);
          id = `${prefix}-${(collection.length + index + 1).toString().padStart(3, '0')}`;
        } else {
          // Default fallback
          id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${index}`;
        }
      }
      
      return {
        ...item,
        id,
        createdBy: item.createdBy || 'system',
        createdDate: item.createdDate || timestamp
      };
    });
    
    // Add all items to the collection
    collection.push(...processedItems);
    
    return processedItems;
  },
  
  /**
   * Add a single item to a collection
   * @param collectionName The name of the collection to add the item to
   * @param item The item to add
   * @returns The added item with generated ID
   */
  addItem<T extends DbItem>(collectionName: keyof typeof db, item: T): T {
    return this.addToCollection(collectionName, [item])[0];
  },

  /**
   * Update an item in a collection
   * @param collectionName The name of the collection
   * @param id The ID of the item to update
   * @param updateData The data to update
   * @returns The updated item or null if not found
   */
  updateItem<T extends DbItem>(collectionName: keyof typeof db, id: string | number, updateData: Partial<T>): T | null {
    const collection = db[collectionName] as DbCollection;
    if (!collection) {
      throw new Error(`Collection ${collectionName} not found`);
    }
    
    const itemIndex = collection.findIndex(item => item.id === id);
    if (itemIndex === -1) {
      return null;
    }
    
    const timestamp = new Date().toISOString().split('T')[0];
    collection[itemIndex] = {
      ...collection[itemIndex],
      ...updateData,
      modifiedBy: updateData.modifiedBy || 'system',
      modifiedDate: updateData.modifiedDate || timestamp
    };
    
    return collection[itemIndex] as T;
  },

  /**
   * Delete an item from a collection
   * @param collectionName The name of the collection
   * @param id The ID of the item to delete
   * @returns True if deleted, false if not found
   */
  deleteItem(collectionName: keyof typeof db, id: string | number): boolean {
    const collection = db[collectionName] as DbCollection;
    if (!collection) {
      throw new Error(`Collection ${collectionName} not found`);
    }
    
    const itemIndex = collection.findIndex(item => item.id === id);
    if (itemIndex === -1) {
      return false;
    }
    
    collection.splice(itemIndex, 1);
    return true;
  }
};