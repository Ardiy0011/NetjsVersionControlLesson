"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import type { StorageLocation } from "@/types/storageLocation"
import { UseFormReturn, FieldError } from "react-hook-form"

interface StorageLocationFormProps {
  initialData?: Partial<StorageLocation>
  mode?: "create" | "edit"
  onSubmit?: (data: StorageLocation) => void
  onCancel?: () => void
  form: UseFormReturn<StorageLocation>
  isLoading?: boolean
}

export default function StorageLocationForm({ 
  mode = "create", 
  onSubmit,
  onCancel,
  form,
  isLoading = false
}: StorageLocationFormProps) {
  
  // Get form errors and validation state
  const formErrors = form.formState.errors
  const isFormValid = form.formState.isValid

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit(form.getValues());
    }
  };

  const getErrorMessage = (error: FieldError | undefined) => {
    return error?.message as string;
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Storage Location Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            placeholder="Enter storage location name"
            {...form.register("name")}
            className={formErrors.name ? "border-red-500" : ""}
          />
          {formErrors.name && (
            <p className="text-sm text-red-500">
              {getErrorMessage(formErrors.name)}
            </p>
          )}
        </div>

        {/* Storage Location Code */}
        <div className="space-y-2">
          <Label htmlFor="code">Code</Label>
          <Input
            id="code"
            placeholder="Enter code (e.g., MAIN-ARM)"
            maxLength={10}
            {...form.register("code")}
            className={formErrors.code ? "border-red-500" : ""}
          />
          {formErrors.code && (
            <p className="text-sm text-red-500">
              {getErrorMessage(formErrors.code)}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Short code for this location (e.g., MAIN-ARM)
          </p>
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input
          id="description"
          placeholder="Enter a description of this storage location"
          {...form.register("description")}
          className={formErrors.description ? "border-red-500" : ""}
        />
        {formErrors.description && (
          <p className="text-sm text-red-500">
            {getErrorMessage(formErrors.description)}
          </p>
        )}
      </div>

      {/* Address */}
      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <Input
          id="address"
          placeholder="Enter the physical address/location"
          {...form.register("address")}
          className={formErrors.address ? "border-red-500" : ""}
        />
        {formErrors.address && (
          <p className="text-sm text-red-500">
            {getErrorMessage(formErrors.address)}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Security Level */}
        <div className="space-y-2">
          <Label htmlFor="securityLevel">Security Level (1-5)</Label>
          <Input
            id="securityLevel"
            type="number"
            min={1}
            max={5}
            placeholder="1-5"
            {...form.register("securityLevel", { valueAsNumber: true })}
            className={formErrors.securityLevel ? "border-red-500" : ""}
          />
          {formErrors.securityLevel && (
            <p className="text-sm text-red-500">
              {getErrorMessage(formErrors.securityLevel)}
            </p>
          )}
          <p className="text-xs text-muted-foreground">5 = Highest security</p>
        </div>

        {/* Capacity */}
        <div className="space-y-2">
          <Label htmlFor="capacity">Capacity</Label>
          <Input
            id="capacity"
            type="number"
            min={0}
            placeholder="Maximum items"
            {...form.register("capacity", { valueAsNumber: true })}
            className={formErrors.capacity ? "border-red-500" : ""}
          />
          {formErrors.capacity && (
            <p className="text-sm text-red-500">
              {getErrorMessage(formErrors.capacity)}
            </p>
          )}
          <p className="text-xs text-muted-foreground">Maximum items</p>
        </div>

        {/* Current Count */}
        <div className="space-y-2">
          <Label htmlFor="currentCount">Current Count</Label>
          <Input
            id="currentCount"
            type="number"
            min={0}
            placeholder="Current items stored"
            {...form.register("currentCount", { valueAsNumber: true })}
            className={formErrors.currentCount ? "border-red-500" : ""}
          />
          {formErrors.currentCount && (
            <p className="text-sm text-red-500">
              {getErrorMessage(formErrors.currentCount)}
            </p>
          )}
          <p className="text-xs text-muted-foreground">Current items stored</p>
        </div>
      </div>

      {/* Active Status */}
      <div className="flex items-center space-x-2 rounded-md border p-4">
        <Checkbox 
          id="isActive" 
          checked={form.watch("isActive")}
          onCheckedChange={(checked) => form.setValue("isActive", checked as boolean)}
        />
        <div className="space-y-0.5">
          <Label htmlFor="isActive">Active Status</Label>
          <p className="text-sm text-muted-foreground">
            Determine if this storage location is active in the system
          </p>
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
            : (mode === "edit" ? "Update Storage Location" : "Create Storage Location")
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

      {/* Form Actions */}
      <div className="flex gap-4 pt-4">
        <Button 
          type="submit" 
          disabled={isLoading || !isFormValid}
        >
          {isLoading 
            ? (mode === "edit" ? "Updating..." : "Creating...") 
            : (mode === "edit" ? "Update Storage Location" : "Create Storage Location")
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
