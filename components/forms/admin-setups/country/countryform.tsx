"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { Country, Currency } from "@/types/country"
import { useGetCurrencies } from "@/services/currency.service"


interface CountryFormProps {
  initialData?: Partial<Country>
  mode?: "create" | "edit"
  onSubmit?: (data: Country) => void
  onCancel?: () => void, 
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form : any;
  isLoading?: boolean
}

export default function CountryForm({ 
  mode = "create", 
  onSubmit,
  onCancel,
  form,
  isLoading = false
}: CountryFormProps) {
 
  // Get form errors and validation state
  const formErrors = form.formState.errors
  const isFormValid = form.formState.isValid
  const currencies =  (useGetCurrencies().data || []) as Currency[];
  

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      onSubmit && onSubmit(form.getValues());
    }} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Country Name */}
        <div className="space-y-2">
          <Label htmlFor="name">Country Name</Label>
          <Input
            id="name"
            placeholder="e.g., United States"
            {...form.register("name")}
            className={formErrors.name ? "border-red-500" : ""}
          />
          {formErrors.name && (
            <p className="text-sm text-red-500">
              {formErrors.name.message}
            </p>
          )}
        </div>

        {/* Country Code */}
        <div className="space-y-2">
          <Label htmlFor="code">Country Code</Label>
          <Input
            id="code"
            placeholder="e.g., USA, UK, FR"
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
          placeholder="Brief description of the country"
          {...form.register("description")}
          className={formErrors.description ? "border-red-500" : ""}
        />
        {formErrors.description && (
          <p className="text-sm text-red-500">
            {formErrors.description.message}
          </p>
        )}
      </div>

      {/* Currency */}
      <div className="space-y-2">
        <Label htmlFor="currencyId">Currency</Label>
        <Select 
          {...form.register("currencyId")}
          onValueChange={(value) => form.setValue("currencyId", value)}
        >
          <SelectTrigger className={formErrors.currencyId ? "border-red-500" : ""}>
            <SelectValue placeholder="Select currency" />
          </SelectTrigger>
          <SelectContent>
            {currencies.map((currency) => (
              <SelectItem key={currency.id} value={currency.id}>
                {currency.symbol} {currency.code} - {currency.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {formErrors.currencyId && (
          <p className="text-sm text-red-500">
            {formErrors.currencyId.message}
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
            : (mode === "edit" ? "Update Country" : "Create Country")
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
