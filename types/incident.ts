import { BaseEntity } from './base-entity';

/**
 * Represents an incident report
 * Tracks security incidents, accidents, violations, etc.
 */
export interface Incident extends BaseEntity {
  id: string;
  incidentNumber: string; // Auto-generated unique identifier
  title: string;
  description: string;
  incidentType: 'security' | 'safety' | 'equipment' | 'personnel' | 'compliance' | 'weapon' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'draft' | 'reported' | 'investigating' | 'resolved' | 'closed';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  
  // Date and time information
  incidentDate: string;
  incidentTime: string;
  reportedDate: string;
  
  // Location information
  location: string;
  exactLocation?: string; // More specific location details
  
  // People involved
  reportedBy: string; // Person who reported the incident
  involvedPersonnel: string[]; // People involved in the incident
  witnesses: string[]; // Witnesses to the incident
  assignedInvestigator?: string; // Person assigned to investigate
  
  // Incident details
  injuriesReported: boolean;
  propertyDamage: boolean;
  weaponsInvolved: boolean;
  evidenceCollected: boolean;
  
  // Related information
  weaponIds?: string[]; // Related weapons if any
  equipmentInvolved?: string[]; // Equipment involved
  
  // Follow-up information
  immediateActions: string; // Actions taken immediately
  investigationNotes?: string; // Investigation findings
  correctiveActions?: string; // Actions to prevent recurrence
  lessonsLearned?: string; // Lessons learned from the incident
  
  // Resolution
  resolutionDate?: string;
  resolutionNotes?: string;
  
  // Compliance and reporting
  regulatoryReporting: boolean; // Whether it needs to be reported to authorities
  reportedToAuthorities?: boolean;
  authorityReportDate?: string;
  
  // Attachments and evidence
  attachments?: string[]; // File paths or IDs
  photos?: string[]; // Photo evidence
  
  // Cost impact
  estimatedCost?: number;
  actualCost?: number;
}

/**
 * Form data interface for creating/editing incidents
 */
export interface IncidentFormData {
  id?: string;
  title: string;
  description: string;
  incidentType: Incident['incidentType'];
  severity: Incident['severity'];
  priority: Incident['priority'];
  incidentDate: string | Date;
  incidentTime: string;
  location: string;
  exactLocation?: string;
  reportedBy: string;
  involvedPersonnel: string[];
  witnesses: string[];
  injuriesReported: boolean;
  propertyDamage: boolean;
  weaponsInvolved: boolean;
  evidenceCollected: boolean;
  weaponIds?: string[];
  equipmentInvolved?: string[];
  immediateActions: string;
  regulatoryReporting: boolean;
  estimatedCost?: number;
}

/**
 * Incident statistics interface
 */
export interface IncidentStats {
  total: number;
  byType: Record<Incident['incidentType'], number>;
  bySeverity: Record<Incident['severity'], number>;
  byStatus: Record<Incident['status'], number>;
  openIncidents: number;
  closedIncidents: number;
  averageResolutionTime: number; // in days
}
