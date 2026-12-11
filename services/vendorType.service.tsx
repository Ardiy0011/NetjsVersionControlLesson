"use client"

import { VendorType } from "@/types/vendorType"

// Mock data for development
const mockVendorTypes: VendorType[] = [
  {
    id: "1",
    code: "RESTAURANT",
    name: "Restaurant",
    description: "Food service establishments and eateries",
    createdBy: "system",
    modifiedBy: "system",
    createdDate: "2024-01-15T10:00:00Z",
    modifiedDate: "2024-01-15T10:00:00Z"
  },
  {
    id: "2", 
    code: "GROCERY",
    name: "Grocery Store",
    description: "Supermarkets and grocery retailers",
    createdBy: "system",
    modifiedBy: "system",
    createdDate: "2024-01-15T10:00:00Z",
    modifiedDate: "2024-01-15T10:00:00Z"
  },
  {
    id: "3",
    code: "PHARMACY",
    name: "Pharmacy",
    description: "Medicine and healthcare product vendors",
    createdBy: "system",
    modifiedBy: "system",
    createdDate: "2024-01-15T10:00:00Z",
    modifiedDate: "2024-01-15T10:00:00Z"
  },
  {
    id: "4",
    code: "RETAIL",
    name: "Retail Store",
    description: "General retail and merchandise vendors",
    createdBy: "system",
    modifiedBy: "system",
    createdDate: "2024-01-15T10:00:00Z",
    modifiedDate: "2024-01-15T10:00:00Z"
  },
  {
    id: "5",
    code: "ELECTRONICS",
    name: "Electronics Store",
    description: "Technology and electronic product vendors",
    createdBy: "system",
    modifiedBy: "system",
    createdDate: "2024-01-15T10:00:00Z",
    modifiedDate: "2024-01-15T10:00:00Z"
  }
]

class VendorTypeService {
  private baseUrl = "/api/vendor-types"
  private mockData = mockVendorTypes

  async getAll(): Promise<VendorType[]> {
    // In production, this would be:
    // const response = await fetch(this.baseUrl)
    // return response.json()
    
    // For now, return mock data
    return Promise.resolve([...this.mockData])
  }

  async getById(id: string): Promise<VendorType> {
    // In production, this would be:
    // const response = await fetch(`${this.baseUrl}/${id}`)
    // return response.json()
    
    const vendorType = this.mockData.find(v => v.id === id)
    if (!vendorType) {
      throw new Error(`VendorType with id ${id} not found`)
    }
    return Promise.resolve({ ...vendorType })
  }

  async create(vendorType: Omit<VendorType, 'id' | 'createdDate' | 'modifiedDate' | 'createdBy' | 'modifiedBy'>): Promise<VendorType> {
    // In production, this would be:
    // const response = await fetch(this.baseUrl, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(vendorType)
    // })
    // return response.json()
    
    const newVendorType: VendorType = {
      ...vendorType,
      id: Date.now().toString(),
      createdBy: "current-user",
      modifiedBy: "current-user",
      createdDate: new Date().toISOString(),
      modifiedDate: new Date().toISOString()
    }
    
    this.mockData.push(newVendorType)
    return Promise.resolve({ ...newVendorType })
  }

  async update(id: string, vendorType: Partial<VendorType>): Promise<VendorType> {
    // In production, this would be:
    // const response = await fetch(`${this.baseUrl}/${id}`, {
    //   method: 'PUT',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(vendorType)
    // })
    // return response.json()
    
    const index = this.mockData.findIndex(v => v.id === id)
    if (index === -1) {
      throw new Error(`VendorType with id ${id} not found`)
    }
    
    this.mockData[index] = {
      ...this.mockData[index],
      ...vendorType,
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
      throw new Error(`VendorType with id ${id} not found`)
    }
    
    this.mockData.splice(index, 1)
    return Promise.resolve()
  }
}

export const vendorTypeService = new VendorTypeService()
