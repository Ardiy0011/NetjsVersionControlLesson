"use client";

import { MaintenanceSchedule, MaintenanceRecord, MaintenanceTechnician, MaintenancePart, MaintenanceStatistics, MaintenanceScheduleFormData, MaintenanceRecordFormData } from "@/types/maintenance";

class MaintenanceService {
  private baseUrl = "/api/maintenance";

  // Maintenance Schedule APIs
  async getSchedules(): Promise<MaintenanceSchedule[]> {
    // Mock data for now
    return [
      {
        id: "1",
        weaponId: "w1",
        weaponSerialNumber: "AR-2024-001",
        weaponModel: "M4A1 Carbine",
        maintenanceType: "routine",
        priority: "medium",
        scheduledDate: "2025-08-28T09:00:00Z",
        dueDate: "2025-08-30T17:00:00Z",
        status: "scheduled",
        estimatedDuration: 2,
        assignedTechnician: "John Smith",
        description: "Routine cleaning and inspection",
        createdBy: "system",
        createdDate: "2025-08-26T10:00:00Z",
        modifiedDate: "2025-08-26T10:00:00Z"
      },
      {
        id: "2",
        weaponId: "w2",
        weaponSerialNumber: "AR-2024-002",
        weaponModel: "M16A4",
        maintenanceType: "preventive",
        priority: "high",
        scheduledDate: "2025-08-27T14:00:00Z",
        dueDate: "2025-08-27T16:00:00Z",
        status: "in-progress",
        estimatedDuration: 3,
        assignedTechnician: "Mike Johnson",
        description: "Barrel replacement and timing adjustment",
        createdBy: "system",
        createdDate: "2025-08-25T08:00:00Z",
        modifiedDate: "2025-08-27T14:30:00Z"
      },
      {
        id: "3",
        weaponId: "w3",
        weaponSerialNumber: "AR-2024-003",
        weaponModel: "M249 SAW",
        maintenanceType: "corrective",
        priority: "critical",
        scheduledDate: "2025-08-26T08:00:00Z",
        dueDate: "2025-08-26T12:00:00Z",
        status: "overdue",
        estimatedDuration: 4,
        assignedTechnician: "Sarah Wilson",
        description: "Emergency repair - feeding mechanism malfunction",
        createdBy: "system",
        createdDate: "2025-08-25T15:00:00Z",
        modifiedDate: "2025-08-26T13:00:00Z"
      }
    ];
  }

  async createSchedule(data: MaintenanceScheduleFormData): Promise<MaintenanceSchedule> {
    const newSchedule: MaintenanceSchedule = {
      id: Date.now().toString(),
      ...data,
      weaponSerialNumber: "AR-2024-" + Math.random().toString().substr(2, 3),
      weaponModel: "M4A1 Carbine",
      status: "scheduled",
      createdBy: "current-user",
      createdDate: new Date().toISOString(),
      modifiedDate: new Date().toISOString()
    };
    return newSchedule;
  }

  async updateSchedule(id: string, data: Partial<MaintenanceScheduleFormData>): Promise<MaintenanceSchedule> {
    const existing = await this.getScheduleById(id);
    return {
      ...existing,
      ...data,
      modifiedBy: "current-user",
      modifiedDate: new Date().toISOString()
    };
  }

  async getScheduleById(id: string): Promise<MaintenanceSchedule> {
    const schedules = await this.getSchedules();
    const schedule = schedules.find(s => s.id === id);
    if (!schedule) throw new Error("Schedule not found");
    return schedule;
  }

  async deleteSchedule(id: string): Promise<void> {
    console.log(`Deleting schedule ${id}`);
  }

  // Maintenance Records APIs
  async getRecords(): Promise<MaintenanceRecord[]> {
    return [
      {
        id: "r1",
        weaponId: "w1",
        weaponSerialNumber: "AR-2024-001",
        weaponModel: "M4A1 Carbine",
        maintenanceType: "routine",
        performedDate: "2025-08-20T10:00:00Z",
        technician: "John Smith",
        duration: 2.5,
        workPerformed: "Complete disassembly, cleaning, lubrication, and reassembly. Headspace and timing check.",
        partsReplaced: ["Firing pin", "Extractor spring"],
        cost: 45.50,
        condition: "excellent",
        nextMaintenanceDate: "2025-11-20T10:00:00Z",
        createdBy: "system",
        createdDate: "2025-08-20T12:30:00Z",
        modifiedDate: "2025-08-20T12:30:00Z"
      },
      {
        id: "r2",
        weaponId: "w2",
        weaponSerialNumber: "AR-2024-002",
        weaponModel: "M16A4",
        maintenanceType: "preventive",
        performedDate: "2025-08-15T09:00:00Z",
        technician: "Mike Johnson",
        duration: 3,
        workPerformed: "Barrel inspection, bolt carrier group service, trigger group adjustment.",
        cost: 78.25,
        condition: "good",
        issues: ["Minor barrel wear noted"],
        recommendations: ["Monitor barrel wear, plan replacement in 6 months"],
        nextMaintenanceDate: "2025-11-15T09:00:00Z",
        createdBy: "system",
        createdDate: "2025-08-15T12:00:00Z",
        modifiedDate: "2025-08-15T12:00:00Z"
      }
    ];
  }

  async createRecord(data: MaintenanceRecordFormData): Promise<MaintenanceRecord> {
    const newRecord: MaintenanceRecord = {
      id: Date.now().toString(),
      ...data,
      weaponSerialNumber: "AR-2024-" + Math.random().toString().substr(2, 3),
      weaponModel: "M4A1 Carbine",
      createdBy: "current-user",
      createdDate: new Date().toISOString(),
      modifiedDate: new Date().toISOString()
    };
    return newRecord;
  }

  async updateRecord(id: string, data: Partial<MaintenanceRecordFormData>): Promise<MaintenanceRecord> {
    const existing = await this.getRecordById(id);
    return {
      ...existing,
      ...data,
      modifiedBy: "current-user",
      modifiedDate: new Date().toISOString()
    };
  }

  async getRecordById(id: string): Promise<MaintenanceRecord> {
    const records = await this.getRecords();
    const record = records.find(r => r.id === id);
    if (!record) throw new Error("Record not found");
    return record;
  }

  // Technicians APIs
  async getTechnicians(): Promise<MaintenanceTechnician[]> {
    return [
      {
        id: "t1",
        employeeId: "EMP001",
        firstName: "John",
        lastName: "Smith",
        email: "john.smith@gwms.mil",
        phone: "(555) 123-4567",
        certifications: ["Small Arms Repair", "Advanced Firearms Maintenance"],
        specializations: ["Rifles", "Machine Guns"],
        status: "active",
        hireDate: "2020-03-15T00:00:00Z",
        level: "senior",
        createdBy: "system",
        createdDate: "2020-03-15T00:00:00Z",
        modifiedDate: "2025-08-26T10:00:00Z"
      },
      {
        id: "t2",
        employeeId: "EMP002",
        firstName: "Mike",
        lastName: "Johnson",
        email: "mike.johnson@gwms.mil",
        phone: "(555) 234-5678",
        certifications: ["Pistol Maintenance", "Precision Rifle Systems"],
        specializations: ["Sidearms", "Sniper Rifles"],
        status: "active",
        hireDate: "2019-07-20T00:00:00Z",
        level: "lead",
        createdBy: "system",
        createdDate: "2019-07-20T00:00:00Z",
        modifiedDate: "2025-08-26T10:00:00Z"
      },
      {
        id: "t3",
        employeeId: "EMP003",
        firstName: "Sarah",
        lastName: "Wilson",
        email: "sarah.wilson@gwms.mil",
        phone: "(555) 345-6789",
        certifications: ["Heavy Weapons Systems", "Electronics Maintenance"],
        specializations: ["Crew Served Weapons", "Optics"],
        status: "active",
        hireDate: "2021-01-10T00:00:00Z",
        level: "senior",
        createdBy: "system",
        createdDate: "2021-01-10T00:00:00Z",
        modifiedDate: "2025-08-26T10:00:00Z"
      }
    ];
  }

  // Statistics APIs
  async getStatistics(): Promise<MaintenanceStatistics> {
    return {
      totalScheduled: 15,
      completed: 8,
      inProgress: 3,
      overdue: 2,
      averageCompletionTime: 2.8,
      upcomingWeek: 6,
      criticalPriority: 1,
      costThisMonth: 1245.75,
      weaponsUnderMaintenance: 5
    };
  }

  // Parts APIs
  async getParts(): Promise<MaintenancePart[]> {
    return [
      {
        id: "p1",
        partNumber: "FP-556-001",
        name: "Firing Pin",
        description: "Standard firing pin for 5.56mm rifles",
        category: "Fire Control",
        manufacturer: "Military Standard",
        unitCost: 12.50,
        stockQuantity: 25,
        minimumStock: 5,
        compatibleWeapons: ["M4A1", "M16A4"],
        supplier: "Defense Supply Co.",
        createdBy: "system",
        createdDate: "2025-01-15T00:00:00Z",
        modifiedDate: "2025-08-26T10:00:00Z"
      },
      {
        id: "p2",
        partNumber: "ES-556-002",
        name: "Extractor Spring",
        description: "Extractor spring assembly for 5.56mm rifles",
        category: "Extraction System",
        manufacturer: "Military Standard",
        unitCost: 8.75,
        stockQuantity: 15,
        minimumStock: 10,
        compatibleWeapons: ["M4A1", "M16A4"],
        supplier: "Defense Supply Co.",
        lastOrderDate: "2025-07-15T00:00:00Z",
        createdBy: "system",
        createdDate: "2025-01-15T00:00:00Z",
        modifiedDate: "2025-08-26T10:00:00Z"
      }
    ];
  }
}

export const maintenanceService = new MaintenanceService();
