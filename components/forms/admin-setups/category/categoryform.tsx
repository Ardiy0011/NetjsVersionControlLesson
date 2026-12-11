"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Category } from "@/types/category"

interface CategoryFormProps {
  initialData?: Partial<Category>
  mode?: "create" | "edit"
  onSubmit?: (data: Category) => void
  onCancel?: () => void
  form: any // eslint-disable-line @typescript-eslint/no-explicit-any
  isLoading?: boolean
}

export default function CategoryForm({ 
  mode = "create", 
  onSubmit,
  onCancel,
  form,
  isLoading = false
}: CategoryFormProps) {
 
  // Get form errors and validation state
  const formErrors = form.formState.errors
  const isFormValid = form.formState.isValid

  // Auto-generate code from name
  const handleNameChange = (value: string) => {
    form.setValue("name", value)
    
    // Auto-generate category code from name if it's empty or in create mode
    if ((!form.getValues("code") || mode === "create") && value.length >= 3) {
      const code = value
        .replace(/[^a-zA-Z\s]/g, '') // Remove non-letters except spaces
        .split(' ')
        .map(word => word.substring(0, 3).toUpperCase())
        .join('')
        .substring(0, 6) // Allow up to 6 characters for category codes
      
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
        {/* Category Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Category Name</Label>
          <Input
            id="name"
            placeholder="e.g., Electronics, Clothing, Books"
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

        {/* Category Code */}
        <div className="space-y-2">
          <Label htmlFor="code">Category Code</Label>
          <Input
            id="code"
            placeholder="e.g., ELEC, CLOTH, BOOKS"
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
          placeholder="Brief description of the category"
          {...form.register("description")}
          className={formErrors.description ? "border-red-500" : ""}
        />
        {formErrors.description && (
          <p className="text-sm text-red-500">
            {formErrors.description.message}
          </p>
        )}
      </div>

      {/* SVG Icon */}
      <div className="space-y-2">
        <Label htmlFor="svgIcon">SVG Icon</Label>
        <Input
          id="svgIcon"
          placeholder="SVG icon code or identifier"
          {...form.register("svgIcon")}
          className={formErrors.svgIcon ? "border-red-500" : ""}
        />
        {formErrors.svgIcon && (
          <p className="text-sm text-red-500">
            {formErrors.svgIcon.message}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          Enter SVG markup or icon identifier for this category
        </p>
      </div>

      {/* Form Actions */}
      <div className="flex gap-4 pt-4">
        <Button 
          type="submit" 
          disabled={isLoading || !isFormValid}
        >
          {isLoading 
            ? (mode === "edit" ? "Updating..." : "Creating...") 
            : (mode === "edit" ? "Update Category" : "Create Category")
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
