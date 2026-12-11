export interface GeoFence {
  id: string;
  name: string;
  description?: string;
  type: 'allowed' | 'restricted' | 'monitoring';
  coordinates: {
    latitude: number;
    longitude: number;
  }[];
  radius?: number; // For circular zones
  status: 'active' | 'inactive';
  createdBy: string;
  createdDate: string;
  updatedBy?: string;
  updatedDate?: string;
}

export interface TrackingSession {
  id: string;
  weaponId: string;
  startTime: string;
  endTime?: string;
  status: 'active' | 'completed' | 'interrupted';
  totalLocations: number;
  averageAccuracy: number;
  distance: number; // Total distance traveled in meters
  createdBy: string;
  createdDate: string;
}

export interface LocationAnalytics {
  weaponId: string;
  timeSpent: number; // In minutes
  mostVisitedZones: {
    zoneName: string;
    visits: number;
    totalTime: number;
  }[];
  movementPattern: 'stationary' | 'regular' | 'irregular' | 'high_mobility';
  riskScore: number; // 0-100
  lastAnalyzed: string;
}

export interface GeoAlert {
  id: string;
  weaponSerialNumber: string;
  weaponModel: string;
  alertType: 'unauthorized_movement' | 'zone_breach' | 'offline' | 'tampering' | 'maintenance_due' | 'geofence_violation';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'acknowledged' | 'resolved' | 'dismissed';
  timestamp: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  description: string;
  assignedTo?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  notes?: string;
  autoResolved?: boolean;
  escalationLevel: number;
}

export interface TrackingConfiguration {
  id: string;
  weaponId: string;
  trackingInterval: number; // In seconds
  accuracyThreshold: number; // In meters
  offlineTimeout: number; // In minutes
  geoFences: string[]; // Array of GeoFence IDs
  alertSettings: {
    movement: boolean;
    zoneBreaches: boolean;
    offline: boolean;
    accuracy: boolean;
  };
  reportingSchedule: 'realtime' | 'hourly' | 'daily' | 'weekly';
  createdBy: string;
  createdDate: string;
  updatedBy?: string;
  updatedDate?: string;
}

export interface LocationHeatmapData {
  latitude: number;
  longitude: number;
  intensity: number; // 0-1
  count: number;
  lastVisited: string;
}

export interface TrackingStatistics {
  totalWeapons: number;
  activeTracking: number;
  offlineWeapons: number;
  averageAccuracy: number;
  alertsToday: number;
  geoFenceViolations: number;
  systemUptime: number;
  lastUpdate: string;
}
