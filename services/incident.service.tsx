import { Incident, IncidentFormData, IncidentStats } from '@/types/incident';
import { db, dbOperations } from '@/sample-db/db';

// Mock locations
const mockLocations = [
  'Main Entrance',
  'Armory A',
  'Armory B',
  'Training Facility',
  'IT Department',
  'Records Department',
  'Administration Building',
  'Security Office',
  'Parking Lot',
  'Perimeter Fence',
  'Communications Center',
  'Evidence Room'
];

// Mock personnel for dropdowns
const mockPersonnel = [
  'Officer Johnson',
  'Officer Smith', 
  'Officer Davis',
  'Officer Thompson',
  'Officer Garcia',
  'Officer Wilson',
  'Officer Murphy',
  'Officer Chen',
  'Supervisor Martinez',
  'Inspector Brown',
  'Admin Rodriguez',
  'Specialist Lee',
  'Clerk Adams'
];

export const incidentService = {
  // Get all incidents
  getIncidents: () => Promise.resolve(db.incidents as Incident[]),
  
  // Get incident by ID
  getIncidentById: (id: string) => 
    Promise.resolve((db.incidents as Incident[]).find(incident => incident.id === id)),
  
  // Create new incident
  createIncident: (data: IncidentFormData): Promise<Incident> => {
    // Convert date to string if it's a Date object
    const incidentDate = typeof data.incidentDate === 'string' 
      ? data.incidentDate 
      : data.incidentDate.toISOString().split('T')[0];
    
    const newIncident = {
      ...data,
      status: 'reported' as const,
      reportedDate: new Date().toISOString().split('T')[0],
      incidentDate,
      createdBy: 'current-user',
      createdDate: new Date().toISOString().split('T')[0]
    };
    
    const savedIncident = dbOperations.addItem('incidents', newIncident);
    return Promise.resolve(savedIncident as Incident);
  },
  
  // Update incident
  updateIncident: (id: string, data: Partial<IncidentFormData>): Promise<Incident> => {
    const incidents = db.incidents as Incident[];
    const index = incidents.findIndex(incident => incident.id === id);
    if (index === -1) {
      return Promise.reject(new Error('Incident not found'));
    }
    
    // Handle date conversion
    let incidentDate = incidents[index].incidentDate;
    if (data.incidentDate) {
      incidentDate = typeof data.incidentDate === 'string' 
        ? data.incidentDate 
        : data.incidentDate.toISOString().split('T')[0];
    }
    
    const updatedIncident = { 
      ...incidents[index], 
      ...data,
      incidentDate
    };
    
    incidents[index] = updatedIncident;
    return Promise.resolve(updatedIncident);
  },
  
  // Delete incident
  deleteIncident: (id: string): Promise<void> => {
    const incidents = db.incidents as Incident[];
    const index = incidents.findIndex(incident => incident.id === id);
    if (index === -1) {
      return Promise.reject(new Error('Incident not found'));
    }
    
    incidents.splice(index, 1);
    return Promise.resolve();
  },
  
  // Get incident statistics
  getIncidentStats: (): Promise<IncidentStats> => {
    const incidents = db.incidents as Incident[];
    const stats: IncidentStats = {
      total: incidents.length,
      byType: {
        security: 0,
        safety: 0,
        equipment: 0,
        personnel: 0,
        compliance: 0,
        weapon: 0,
        other: 0
      },
      bySeverity: {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0
      },
      byStatus: {
        draft: 0,
        reported: 0,
        investigating: 0,
        resolved: 0,
        closed: 0
      },
      openIncidents: 0,
      closedIncidents: 0,
      averageResolutionTime: 0
    };
    
    let totalResolutionTime = 0;
    let resolvedCount = 0;
    
    incidents.forEach(incident => {
      // Count by type
      stats.byType[incident.incidentType]++;
      
      // Count by severity
      stats.bySeverity[incident.severity]++;
      
      // Count by status
      stats.byStatus[incident.status]++;
      
      // Count open vs closed
      if (incident.status === 'closed' || incident.status === 'resolved') {
        stats.closedIncidents++;
        
        // Calculate resolution time if available
        if (incident.resolutionDate) {
          const incidentDate = new Date(incident.incidentDate);
          const resolutionDate = new Date(incident.resolutionDate);
          const resolutionTime = Math.ceil((resolutionDate.getTime() - incidentDate.getTime()) / (1000 * 60 * 60 * 24));
          totalResolutionTime += resolutionTime;
          resolvedCount++;
        }
      } else {
        stats.openIncidents++;
      }
    });
    
    // Calculate average resolution time
    stats.averageResolutionTime = resolvedCount > 0 ? Math.round(totalResolutionTime / resolvedCount) : 0;
    
    return Promise.resolve(stats);
  },
  
  // Get mock data for dropdowns
  getLocations: () => Promise.resolve(mockLocations),
  getPersonnel: () => Promise.resolve(mockPersonnel),
  
  // Search incidents
  searchIncidents: (query: string): Promise<Incident[]> => {
    const incidents = db.incidents as Incident[];
    const results = incidents.filter((incident: Incident) => 
      incident.title.toLowerCase().includes(query.toLowerCase()) ||
      incident.description.toLowerCase().includes(query.toLowerCase()) ||
      incident.incidentNumber.toLowerCase().includes(query.toLowerCase()) ||
      incident.reportedBy.toLowerCase().includes(query.toLowerCase())
    );
    return Promise.resolve(results);
  },
  
  // Filter incidents
  filterIncidents: (filters: {
    type?: string;
    severity?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<Incident[]> => {
    const incidents = db.incidents as Incident[];
    let results = [...incidents];
    
    if (filters.type) {
      results = results.filter(incident => incident.incidentType === filters.type);
    }
    
    if (filters.severity) {
      results = results.filter(incident => incident.severity === filters.severity);
    }
    
    if (filters.status) {
      results = results.filter(incident => incident.status === filters.status);
    }
    
    if (filters.dateFrom) {
      results = results.filter(incident => incident.incidentDate >= filters.dateFrom!);
    }
    
    if (filters.dateTo) {
      results = results.filter(incident => incident.incidentDate <= filters.dateTo!);
    }
    
    return Promise.resolve(results);
  }
};
