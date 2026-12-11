"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { Region, Country } from "@/types/region"
import { useGetCountries } from "@/services/country.service"

interface RegionFormProps {
  initialData?: Partial<Region>
  mode?: "create" | "edit"
  onSubmit?: (data: Region) => void
  onCancel?: () => void
  form: any // eslint-disable-line @typescript-eslint/no-explicit-any
  isLoading?: boolean
}

export default function RegionForm({ 
  mode = "create", 
  onSubmit,
  onCancel,
  form,
  isLoading = false
}: RegionFormProps) {
 
  // Get form errors and validation state
  const formErrors = form.formState.errors
  const isFormValid = form.formState.isValid

  // Fetch countries for the dropdown
  const { data: countriesData = [] } = useGetCountries()
  const countries = countriesData as Country[]

  // Auto-generate code from name
  const handleNameChange = (value: string) => {
    form.setValue("name", value)
    
    // Auto-generate region code from name if it's empty or in create mode
    if ((!form.getValues("code") || mode === "create") && value.length >= 3) {
      const code = value
        .replace(/[^a-zA-Z\s]/g, '') // Remove non-letters except spaces
        .split(' ')
        .map(word => word.substring(0, 3).toUpperCase())
        .join('')
        .substring(0, 6) // Allow up to 6 characters for region codes
      
      if (code.length >= 2) {
        form.setValue("code", code)
      }
    }
  }

  const handleCodeChange = (value: string) => {
    const upperValue = value.toUpperCase().replace(/[^A-Z0-9]/g, '')
    form.setValue("code", upperValue)
  }

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      if (onSubmit) {
        onSubmit(form.getValues());
      }
    }} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Region Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Region Name</Label>
          <Input
            id="name"
            placeholder="e.g., California, Lombardy, Bavaria"
            {...form.register("name")}
            onChange={(e) => handleNameChange(e.target.value)}
            className={formErrors.name ? "border-red-500" : ""}
          />
          {formErrors.name && (
            <p className="text-sm text-red-500">
              {formErrors.name.message}
            </p>
          )}
        </div>

        {/* Region Code */}
        <div className="space-y-2">
          <Label htmlFor="code">Region Code</Label>
          <Input
            id="code"
            placeholder="e.g., CA, LOM, BAV"
            onChange={(e) => handleCodeChange(e.target.value)}
            {...form.register("code")}
            className={formErrors.code ? "border-red-500" : ""}
          />
          {formErrors.code && (
            <p className="text-sm text-red-500">
              {formErrors.code.message}
            </p>
          )}
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input
          id="description"
          placeholder="Brief description of the region"
          {...form.register("description")}
          className={formErrors.description ? "border-red-500" : ""}
        />
        {formErrors.description && (
          <p className="text-sm text-red-500">
            {formErrors.description.message}
          </p>
        )}
      </div>

      {/* Country */}
      <div className="space-y-2">
        <Label htmlFor="countryId">Country</Label>
        <Select 
          {...form.register("countryId")}
          onValueChange={(value) => form.setValue("countryId", value)}
        >
          <SelectTrigger className={formErrors.countryId ? "border-red-500" : ""}>
            <SelectValue placeholder="Select country" />
          </SelectTrigger>
          <SelectContent>
            {countries.map((country) => (
              <SelectItem key={country.id} value={country.id}>
                {country.code} - {country.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {formErrors.countryId && (
          <p className="text-sm text-red-500">
            {formErrors.countryId.message}
          </p>
        )}
      </div>

      {/* Form Actions */}
      <div className="flex gap-4 pt-4">
        <Button 
          type="submit" 
          disabled={isLoading || !isFormValid}
        >
          {isLoading 
            ? (mode === "edit" ? "Updating..." : "Creating...") 
            : (mode === "edit" ? "Update Region" : "Create Region")
          }
        </Button>
        <Button 
          type="button" 
          variant="outline" 
          onClick={() => form.reset()}
          disabled={isLoading}
        >
          Reset
        </Button>
        {onCancel && (
          <Button 
            type="button" 
            variant="ghost" 
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
