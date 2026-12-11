"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Weapon } from "@/types/weapon"
import { Upload } from "lucide-react"

interface WeaponFormProps {
  initialData?: Partial<Weapon>
  mode?: "create" | "edit"
  onSubmit?: () => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: any
  isLoading?: boolean
  // Removed onCancel as it's handled in the parent component
}

export default function WeaponForm({ 
  form
  // Props below are passed but used by parent component
  // mode, isLoading, etc.
}: WeaponFormProps) {
  
  // Lists for dropdowns
  const weaponTypes = [
    "Handgun",
    "Rifle",
    "Shotgun",
    "Submachine Gun",
    "Machine Gun",
    "Sniper Rifle",
    "Grenade Launcher",
    "Other"
  ]

  // Status options are directly used in the SelectContent component

  const locations = [
    "Armory - Bay 1",
    "Armory - Bay 2", 
    "Armory - Bay 3",
    "Field Unit Alpha",
    "Field Unit Beta",
    "Field Unit Gamma",
    "Training Facility",
    "Storage - Section A",
    "Storage - Section B",
    "Storage - Section C",
    "HQ"
  ]

  return (
    <form id="weaponForm" onSubmit={(e) => {
      e.preventDefault();
      // Form submission is now handled by the parent component
    }} className="space-y-4 py-2">
      {/* Basic Information */}
      <Card>
        <CardHeader>
          {/* <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            Essential weapon identification and classification details
          </CardDescription> */}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="serialNumber">Serial Number</Label>
              <Input
                id="serialNumber"
                placeholder="e.g., GL17-789456"
                {...form.register("serialNumber")}
                className={form.formState.errors.serialNumber ? "border-red-500" : ""}
              />
              {form.formState.errors.serialNumber && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.serialNumber.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">Weapon Type</Label>
              <Select 
                onValueChange={(value) => form.setValue("type", value)}
                defaultValue={form.getValues("type")}
              >
                <SelectTrigger className={form.formState.errors.type ? "border-red-500" : ""}>
                  <SelectValue placeholder="Select weapon type" />
                </SelectTrigger>
                <SelectContent>
                  {weaponTypes.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.type && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.type.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="manufacturer">Manufacturer</Label>
              <Input
                id="manufacturer"
                placeholder="e.g., Glock, Colt, Remington"
                {...form.register("manufacturer")}
                className={form.formState.errors.manufacturer ? "border-red-500" : ""}
              />
              {form.formState.errors.manufacturer && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.manufacturer.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Input
                id="model"
                placeholder="e.g., Glock 17, AR-15"
                {...form.register("model")}
                className={form.formState.errors.model ? "border-red-500" : ""}
              />
              {form.formState.errors.model && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.model.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select 
                onValueChange={(value) => form.setValue("status", value)}
                defaultValue={form.getValues("status") || "active"}
              >
                <SelectTrigger className={form.formState.errors.status ? "border-red-500" : ""}>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="decommissioned">Decommissioned</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.status && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.status.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Select 
                onValueChange={(value) => form.setValue("location", value)}
                defaultValue={form.getValues("location")}
              >
                <SelectTrigger className={form.formState.errors.location ? "border-red-500" : ""}>
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map(location => (
                    <SelectItem key={location} value={location}>{location}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.location && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.location.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="caliber">Caliber</Label>
              <Input
                id="caliber"
                placeholder="e.g., 9mm, 5.56mm"
                {...form.register("caliber")}
                className={form.formState.errors.caliber ? "border-red-500" : ""}
              />
              {form.formState.errors.caliber && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.caliber.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastInspection">Last Inspection</Label>
              <Input
                id="lastInspection"
                type="date"
                {...form.register("lastInspection")}
                className={form.formState.errors.lastInspection ? "border-red-500" : ""}
              />
              {form.formState.errors.lastInspection && (
                <p className="text-sm text-red-500">
                  {form.formState.errors.lastInspection.message}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Documents Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>
            Upload related documents and certificates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-1">
              <div className="space-y-2">
                <Label htmlFor="documentType">Document Type</Label>
                <Select defaultValue="certification">
                  <SelectTrigger>
                    <SelectValue placeholder="Select document type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="certification">Certification</SelectItem>
                    <SelectItem value="maintenance">Maintenance Record</SelectItem>
                    <SelectItem value="inspection">Inspection Report</SelectItem>
                    <SelectItem value="registration">Registration Document</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="md:col-span-1">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center h-full flex flex-col justify-center">
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600 text-sm">Drop files or click to upload</p>
                <p className="text-xs text-gray-500">PDF, JPG, PNG (Max 10MB)</p>
                <Button type="button" variant="outline" className="mt-2 mx-auto" size="sm">
                  Choose Files
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Form actions are now handled in the modal footer */}
    </form>
  )
}
