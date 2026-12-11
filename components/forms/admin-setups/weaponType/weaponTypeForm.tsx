"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { WeaponType } from "@/types/weaponType"

interface WeaponTypeFormProps {
  initialData?: Partial<WeaponType>
  mode?: "create" | "edit"
  onSubmit?: (data: WeaponType) => void
  onCancel?: () => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: any
  isLoading?: boolean
}

export default function WeaponTypeForm({ 
  mode = "create", 
  onSubmit, 
  onCancel, 
  form,
  isLoading = false 
}: WeaponTypeFormProps) {
  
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
        {/* Weapon Category Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Category Name</Label>
          <Input
            id="name"
            placeholder="e.g., Rifle, Pistol"
            {...form.register("name")}
            className={formErrors.name ? "border-red-500" : ""}
          />
          {formErrors.name && (
            <p className="text-sm text-red-500">
              {formErrors.name.message}
            </p>
          )}
        </div>

        {/* Weapon Category Code */}
        <div className="space-y-2">
          <Label htmlFor="code">Category Code</Label>
          <Input
            id="code"
            placeholder="e.g., RFL, PST"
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
          placeholder="Brief description of this weapon category"
          {...form.register("description")}
          className={formErrors.description ? "border-red-500" : ""}
        />
        {formErrors.description && (
          <p className="text-sm text-red-500">
            {formErrors.description.message}
          </p>
        )}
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
            : (mode === "edit" ? "Update Type" : "Create Type")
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
