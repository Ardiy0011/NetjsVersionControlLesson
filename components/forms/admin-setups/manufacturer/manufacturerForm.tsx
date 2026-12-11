"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Manufacturer } from "@/types/manufacturer"

interface ManufacturerFormProps {
  initialData?: Partial<Manufacturer>
  mode?: "create" | "edit"
  onSubmit?: (data: Manufacturer) => void
  onCancel?: () => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: any
  isLoading?: boolean
}

export default function ManufacturerForm({ 
  mode = "create", 
  onSubmit, 
  onCancel, 
  form,
  isLoading = false 
}: ManufacturerFormProps) {
  
  // Get form errors and validation state
  const formErrors = form.formState.errors
  const isFormValid = form.formState.isValid

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      onSubmit && onSubmit(form.getValues());
    }} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Manufacturer Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Manufacturer Name</Label>
          <Input
            id="name"
            placeholder="e.g., Glock"
            {...form.register("name")}
            className={formErrors.name ? "border-red-500" : ""}
          />
          {formErrors.name && (
            <p className="text-sm text-red-500">
              {formErrors.name.message}
            </p>
          )}
        </div>

        {/* Manufacturer Code */}
        <div className="space-y-2">
          <Label htmlFor="code">Manufacturer Code</Label>
          <Input
            id="code"
            placeholder="e.g., GLOCK"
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
          placeholder="Brief description of the manufacturer"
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
        <Label htmlFor="country">Country</Label>
        <Input
          id="country"
          placeholder="Country of origin"
          {...form.register("country")}
          className={formErrors.country ? "border-red-500" : ""}
        />
        {formErrors.country && (
          <p className="text-sm text-red-500">
            {formErrors.country.message}
          </p>
        )}
      </div>

      {/* Website */}
      <div className="space-y-2">
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          type="url"
          placeholder="https://www.example.com"
          {...form.register("website")}
          className={formErrors.website ? "border-red-500" : ""}
        />
        {formErrors.website && (
          <p className="text-sm text-red-500">
            {formErrors.website.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contact Email */}
        <div className="space-y-2">
          <Label htmlFor="contactEmail">Contact Email</Label>
          <Input
            id="contactEmail"
            type="email"
            placeholder="contact@example.com"
            {...form.register("contactEmail")}
            className={formErrors.contactEmail ? "border-red-500" : ""}
          />
          {formErrors.contactEmail && (
            <p className="text-sm text-red-500">
              {formErrors.contactEmail.message}
            </p>
          )}
        </div>

        {/* Contact Phone */}
        <div className="space-y-2">
          <Label htmlFor="contactPhone">Contact Phone</Label>
          <Input
            id="contactPhone"
            placeholder="+1 (555) 123-4567"
            {...form.register("contactPhone")}
            className={formErrors.contactPhone ? "border-red-500" : ""}
          />
          {formErrors.contactPhone && (
            <p className="text-sm text-red-500">
              {formErrors.contactPhone.message}
            </p>
          )}
        </div>
      </div>

      {/* Active Status */}
      <div className="flex items-center justify-between space-x-2">
        <Label htmlFor="isActive">Active Status</Label>
        <div className="flex items-center space-x-2">
          <Switch
            id="isActive"
            checked={form.watch("isActive")}
            onCheckedChange={(checked) => form.setValue("isActive", checked)}
            className={formErrors.isActive ? "border-red-500" : ""}
          />
          <span className="text-sm text-muted-foreground">
            {form.watch("isActive") ? "Active" : "Inactive"}
          </span>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex gap-4 pt-4">
        <Button 
          type="submit" 
          disabled={isLoading || !isFormValid}
        >
          {isLoading 
            ? (mode === "edit" ? "Updating..." : "Creating...") 
            : (mode === "edit" ? "Update Manufacturer" : "Create Manufacturer")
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
