"use client"

import { VehicleType } from "@/types/vehicleType"

// Mock data for development
const mockVehicleTypes: VehicleType[] = [
  {
    id: "1",
    code: "MOTORCYCLE",
    name: "Motorcycle",
    description: "Two-wheeled motor vehicle for quick deliveries",
    maximumActiveOrders: 5,
    createdBy: "system",
    modifiedBy: "system",
    createdDate: "2024-01-15T10:00:00Z",
    modifiedDate: "2024-01-15T10:00:00Z"
  },
  {
    id: "2", 
    code: "CAR",
    name: "Car",
    description: "Four-wheeled passenger vehicle for medium deliveries",
    maximumActiveOrders: 8,
    createdBy: "system",
    modifiedBy: "system",
    createdDate: "2024-01-15T10:00:00Z",
    modifiedDate: "2024-01-15T10:00:00Z"
  },
  {
    id: "3",
    code: "VAN",
    name: "Van", 
    description: "Large vehicle for bulk deliveries",
    maximumActiveOrders: 12,
    createdBy: "system",
    modifiedBy: "system",
    createdDate: "2024-01-15T10:00:00Z",
    modifiedDate: "2024-01-15T10:00:00Z"
  },
  {
    id: "4",
    code: "TRUCK",
    name: "Truck",
    description: "Heavy duty vehicle for large volume deliveries",
    maximumActiveOrders: 15,
    createdBy: "system",
    modifiedBy: "system",
    createdDate: "2024-01-15T10:00:00Z",
    modifiedDate: "2024-01-15T10:00:00Z"
  }
]

class VehicleTypeService {
  private baseUrl = "/api/vehicle-types"
  private mockData = mockVehicleTypes

  async getAll(): Promise<VehicleType[]> {
    // In production, this would be:
    // const response = await fetch(this.baseUrl)
    // return response.json()
    
    // For now, return mock data
    return Promise.resolve([...this.mockData])
  }

  async getById(id: string): Promise<VehicleType> {
    // In production, this would be:
    // const response = await fetch(`${this.baseUrl}/${id}`)
    // return response.json()
    
    const vehicleType = this.mockData.find(v => v.id === id)
    if (!vehicleType) {
      throw new Error(`VehicleType with id ${id} not found`)
    }
    return Promise.resolve({ ...vehicleType })
  }

  async create(vehicleType: Omit<VehicleType, 'id' | 'createdDate' | 'modifiedDate' | 'createdBy' | 'modifiedBy'>): Promise<VehicleType> {
    // In production, this would be:
    // const response = await fetch(this.baseUrl, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(vehicleType)
    // })
    // return response.json()
    
    const newVehicleType: VehicleType = {
      ...vehicleType,
      id: Date.now().toString(),
      createdBy: "current-user",
      modifiedBy: "current-user",
      createdDate: new Date().toISOString(),
      modifiedDate: new Date().toISOString()
    }
    
    this.mockData.push(newVehicleType)
    return Promise.resolve({ ...newVehicleType })
  }

  async update(id: string, vehicleType: Partial<VehicleType>): Promise<VehicleType> {
    // In production, this would be:
    // const response = await fetch(`${this.baseUrl}/${id}`, {
    //   method: 'PUT',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(vehicleType)
    // })
    // return response.json()
    
    const index = this.mockData.findIndex(v => v.id === id)
    if (index === -1) {
      throw new Error(`VehicleType with id ${id} not found`)
    }
    
    this.mockData[index] = {
      ...this.mockData[index],
      ...vehicleType,
      modifiedBy: "current-user",
      modifiedDate: new Date().toISOString()
    }
    
    return Promise.resolve({ ...this.mockData[index] })
  }

  async delete(id: string): Promise<void> {
    // In production, this would be:
    // await fetch(`${this.baseUrl}/${id}`, { method: 'DELETE' })
    
    const index = this.mockData.findIndex(v => v.id === id)
    if (index === -1) {
      throw new Error(`VehicleType with id ${id} not found`)
    }
    
    this.mockData.splice(index, 1)
    return Promise.resolve()
  }
}

export const vehicleTypeService = new VehicleTypeService()
