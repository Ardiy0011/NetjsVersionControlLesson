import { GeoFence, TrackingSession, LocationAnalytics, GeoAlert, TrackingConfiguration, LocationHeatmapData, TrackingStatistics } from "@/types/geo-tracking";
import { WeaponLocation } from "@/types/weapon-location";

// Mock data for geo-tracking services
const mockGeoFences: GeoFence[] = [
  {
    id: "GF001",
    name: "Main Armory",
    description: "Primary weapon storage facility",
    type: "allowed",
    coordinates: [
      { latitude: 40.7128, longitude: -74.0060 },
      { latitude: 40.7130, longitude: -74.0058 },
      { latitude: 40.7132, longitude: -74.0062 },
      { latitude: 40.7130, longitude: -74.0064 }
    ],
    status: "active",
    createdBy: "System Admin",
    createdDate: "2024-01-15T08:00:00Z"
  },
  {
    id: "GF002", 
    name: "Restricted Zone Alpha",
    description: "High-security restricted area",
    type: "restricted",
    coordinates: [
      { latitude: 40.7140, longitude: -74.0070 },
      { latitude: 40.7142, longitude: -74.0068 },
      { latitude: 40.7144, longitude: -74.0072 },
      { latitude: 40.7142, longitude: -74.0074 }
    ],
    status: "active",
    createdBy: "Security Chief",
    createdDate: "2024-01-20T09:30:00Z"
  }
];

const mockTrackingSessions: TrackingSession[] = [
  {
    id: "TS001",
    weaponId: "WPN-2024-001",
    startTime: "2024-08-26T08:00:00Z",
    status: "active",
    totalLocations: 45,
    averageAccuracy: 3.2,
    distance: 1250,
    createdBy: "System",
    createdDate: "2024-08-26T08:00:00Z"
  },
  {
    id: "TS002",
    weaponId: "WPN-2024-002",
    startTime: "2024-08-25T14:00:00Z",
    endTime: "2024-08-25T18:00:00Z",
    status: "completed",
    totalLocations: 78,
    averageAccuracy: 2.8,
    distance: 2100,
    createdBy: "System",
    createdDate: "2024-08-25T14:00:00Z"
  }
];

const mockLocationAnalytics: LocationAnalytics[] = [
  {
    weaponId: "WPN-2024-001",
    timeSpent: 480, // 8 hours
    mostVisitedZones: [
      { zoneName: "Main Armory", visits: 12, totalTime: 360 },
      { zoneName: "Training Ground", visits: 8, totalTime: 120 }
    ],
    movementPattern: "regular",
    riskScore: 15,
    lastAnalyzed: "2024-08-26T14:00:00Z"
  }
];

const mockAlerts: GeoAlert[] = [
  {
    id: "ALT001",
    weaponSerialNumber: "WPN-2024-001",
    weaponModel: "M4A1 Carbine",
    alertType: "unauthorized_movement",
    severity: "high",
    status: "active",
    timestamp: "2024-08-26T14:30:00Z",
    location: {
      latitude: 40.7128,
      longitude: -74.0060,
      address: "New York, NY 10001"
    },
    description: "Weapon detected movement outside authorized zone between 14:15-14:30",
    assignedTo: "Security Team Alpha",
    escalationLevel: 1
  }
];

const mockTrackingConfigs: TrackingConfiguration[] = [
  {
    id: "TC001",
    weaponId: "WPN-2024-001",
    trackingInterval: 30,
    accuracyThreshold: 5,
    offlineTimeout: 60,
    geoFences: ["GF001", "GF002"],
    alertSettings: {
      movement: true,
      zoneBreaches: true,
      offline: true,
      accuracy: true
    },
    reportingSchedule: "realtime",
    createdBy: "Admin",
    createdDate: "2024-08-01T10:00:00Z"
  }
];

export class GeoTrackingService {
  // GeoFence operations
  static async getGeoFences(): Promise<GeoFence[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockGeoFences;
  }

  static async createGeoFence(fence: Omit<GeoFence, 'id' | 'createdDate'>): Promise<GeoFence> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newFence: GeoFence = {
      ...fence,
      id: `GF${String(mockGeoFences.length + 1).padStart(3, '0')}`,
      createdDate: new Date().toISOString()
    };
    mockGeoFences.push(newFence);
    return newFence;
  }

  static async updateGeoFence(id: string, updates: Partial<GeoFence>): Promise<GeoFence> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockGeoFences.findIndex(f => f.id === id);
    if (index === -1) throw new Error('GeoFence not found');
    
    mockGeoFences[index] = { 
      ...mockGeoFences[index], 
      ...updates,
      updatedDate: new Date().toISOString()
    };
    return mockGeoFences[index];
  }

  static async deleteGeoFence(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const index = mockGeoFences.findIndex(f => f.id === id);
    if (index === -1) throw new Error('GeoFence not found');
    mockGeoFences.splice(index, 1);
  }

  // Tracking Session operations
  static async getTrackingSessions(): Promise<TrackingSession[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockTrackingSessions;
  }

  static async getTrackingSessionsByWeapon(weaponId: string): Promise<TrackingSession[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockTrackingSessions.filter(s => s.weaponId === weaponId);
  }

  static async startTrackingSession(weaponId: string): Promise<TrackingSession> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newSession: TrackingSession = {
      id: `TS${String(mockTrackingSessions.length + 1).padStart(3, '0')}`,
      weaponId,
      startTime: new Date().toISOString(),
      status: "active",
      totalLocations: 0,
      averageAccuracy: 0,
      distance: 0,
      createdBy: "System",
      createdDate: new Date().toISOString()
    };
    mockTrackingSessions.push(newSession);
    return newSession;
  }

  static async endTrackingSession(sessionId: string): Promise<TrackingSession> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const session = mockTrackingSessions.find(s => s.id === sessionId);
    if (!session) throw new Error('Tracking session not found');
    
    session.status = "completed";
    session.endTime = new Date().toISOString();
    return session;
  }

  // Location Analytics
  static async getLocationAnalytics(weaponId: string): Promise<LocationAnalytics | null> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockLocationAnalytics.find(a => a.weaponId === weaponId) || null;
  }

  static async generateLocationAnalytics(weaponId: string): Promise<LocationAnalytics> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    // In real implementation, this would analyze location data
    const analytics: LocationAnalytics = {
      weaponId,
      timeSpent: Math.floor(Math.random() * 600) + 60,
      mostVisitedZones: [
        { zoneName: "Main Armory", visits: Math.floor(Math.random() * 20) + 5, totalTime: Math.floor(Math.random() * 300) + 60 },
        { zoneName: "Training Ground", visits: Math.floor(Math.random() * 15) + 3, totalTime: Math.floor(Math.random() * 200) + 30 }
      ],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      movementPattern: ["stationary", "regular", "irregular", "high_mobility"][Math.floor(Math.random() * 4)] as any,
      riskScore: Math.floor(Math.random() * 100),
      lastAnalyzed: new Date().toISOString()
    };
    
    const existingIndex = mockLocationAnalytics.findIndex(a => a.weaponId === weaponId);
    if (existingIndex >= 0) {
      mockLocationAnalytics[existingIndex] = analytics;
    } else {
      mockLocationAnalytics.push(analytics);
    }
    
    return analytics;
  }

  // Alert operations
  static async getAlerts(): Promise<GeoAlert[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockAlerts;
  }

  static async getActiveAlerts(): Promise<GeoAlert[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockAlerts.filter(a => a.status === 'active');
  }

  static async acknowledgeAlert(alertId: string, acknowledgedBy: string): Promise<GeoAlert> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const alert = mockAlerts.find(a => a.id === alertId);
    if (!alert) throw new Error('Alert not found');
    
    alert.status = 'acknowledged';
    alert.notes = `Acknowledged by ${acknowledgedBy}`;
    return alert;
  }

  static async resolveAlert(alertId: string, resolvedBy: string, notes?: string): Promise<GeoAlert> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const alert = mockAlerts.find(a => a.id === alertId);
    if (!alert) throw new Error('Alert not found');
    
    alert.status = 'resolved';
    alert.resolvedAt = new Date().toISOString();
    alert.resolvedBy = resolvedBy;
    if (notes) alert.notes = notes;
    return alert;
  }

  // Configuration operations
  static async getTrackingConfiguration(weaponId: string): Promise<TrackingConfiguration | null> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockTrackingConfigs.find(c => c.weaponId === weaponId) || null;
  }

  static async updateTrackingConfiguration(weaponId: string, config: Partial<TrackingConfiguration>): Promise<TrackingConfiguration> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const existingIndex = mockTrackingConfigs.findIndex(c => c.weaponId === weaponId);
    
    if (existingIndex >= 0) {
      mockTrackingConfigs[existingIndex] = {
        ...mockTrackingConfigs[existingIndex],
        ...config,
        updatedDate: new Date().toISOString()
      };
      return mockTrackingConfigs[existingIndex];
    } else {
      const newConfig: TrackingConfiguration = {
        id: `TC${String(mockTrackingConfigs.length + 1).padStart(3, '0')}`,
        weaponId,
        trackingInterval: 30,
        accuracyThreshold: 5,
        offlineTimeout: 60,
        geoFences: [],
        alertSettings: {
          movement: true,
          zoneBreaches: true,
          offline: true,
          accuracy: true
        },
        reportingSchedule: "realtime",
        createdBy: "System",
        createdDate: new Date().toISOString(),
        ...config
      };
      mockTrackingConfigs.push(newConfig);
      return newConfig;
    }
  }

  // Heatmap data
  static async getLocationHeatmapData(weaponId?: string): Promise<LocationHeatmapData[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    // Generate mock heatmap data
    const heatmapData: LocationHeatmapData[] = [];
    const baseLatitude = 40.7128;
    const baseLongitude = -74.0060;
    
    for (let i = 0; i < 50; i++) {
      heatmapData.push({
        latitude: baseLatitude + (Math.random() - 0.5) * 0.01,
        longitude: baseLongitude + (Math.random() - 0.5) * 0.01,
        intensity: Math.random(),
        count: Math.floor(Math.random() * 20) + 1,
        lastVisited: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString()
      });
    }
    
    return heatmapData;
  }

  // Statistics
  static async getTrackingStatistics(): Promise<TrackingStatistics> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return {
      totalWeapons: 245,
      activeTracking: 238,
      offlineWeapons: 7,
      averageAccuracy: 3.2,
      alertsToday: 12,
      geoFenceViolations: 3,
      systemUptime: 99.7,
      lastUpdate: new Date().toISOString()
    };
  }

  // Real-time location updates
  static async getRealtimeLocations(): Promise<WeaponLocation[]> {
    await new Promise(resolve => setTimeout(resolve, 200));
    // This would connect to real-time tracking system
    // For now, return mock real-time data
    return [
      {
        id: "LOC001",
        weaponId: "WPN-2024-001",
        latitude: 40.7128 + (Math.random() - 0.5) * 0.001,
        longitude: -74.0060 + (Math.random() - 0.5) * 0.001,
        accuracy: Math.random() * 5 + 1,
        timestamp: new Date().toISOString(),
        reportedBy: "GPS Tracker",
        status: "active"
      }
    ];
  }

  // Historical movement data
  static async getMovementHistory(weaponId: string, startDate: string, endDate: string): Promise<WeaponLocation[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    // Generate mock historical data
    const history: WeaponLocation[] = [];
    const startTime = new Date(startDate).getTime();
    const endTime = new Date(endDate).getTime();
    const interval = (endTime - startTime) / 100; // 100 points
    
    for (let i = 0; i < 100; i++) {
      history.push({
        id: `LOC${String(i + 1).padStart(3, '0')}`,
        weaponId,
        latitude: 40.7128 + (Math.random() - 0.5) * 0.01,
        longitude: -74.0060 + (Math.random() - 0.5) * 0.01,
        accuracy: Math.random() * 5 + 1,
        timestamp: new Date(startTime + i * interval).toISOString(),
        reportedBy: "GPS Tracker",
        status: "active"
      });
    }
    
    return history;
  }
}
