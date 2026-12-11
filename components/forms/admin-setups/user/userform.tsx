"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import type { User } from "@/types/user"

interface UserFormProps {
  initialData?: Partial<User>
  mode?: "create" | "edit"
  onSubmit?: (data: User) => void
  onCancel?: () => void
  form: any // eslint-disable-line @typescript-eslint/no-explicit-any
  isLoading?: boolean
}

export default function UserForm({ 
  mode = "create", 
  onSubmit,
  onCancel,
  form,
  isLoading = false
}: UserFormProps) {
 
  // Get form errors and validation state
  const formErrors = form.formState.errors

  const handleIsAdminChange = (checked: boolean) => {
    form.setValue("isAdmin", checked)
  }

  const handleTwoFactorChange = (checked: boolean) => {
    form.setValue("twoFactorEnabled", checked)
  }

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      if (onSubmit) {
        onSubmit(form.getValues());
      }
    }} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* First Name */}
        <div className="space-y-2">
          <Label htmlFor="firstName">First Name</Label>
          <Input
            id="firstName"
            placeholder="Enter first name"
            {...form.register("firstName")}
            className={formErrors.firstName ? "border-red-500" : ""}
          />
          {formErrors.firstName && (
            <p className="text-sm text-red-500">
              {formErrors.firstName.message}
            </p>
          )}
        </div>

        {/* Last Name */}
        <div className="space-y-2">
          <Label htmlFor="lastName">Last Name</Label>
          <Input
            id="lastName"
            placeholder="Enter last name"
            {...form.register("lastName")}
            className={formErrors.lastName ? "border-red-500" : ""}
          />
          {formErrors.lastName && (
            <p className="text-sm text-red-500">
              {formErrors.lastName.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Username */}
        <div className="space-y-2">
          <Label htmlFor="userName">Username</Label>
          <Input
            id="userName"
            placeholder="Enter username"
            {...form.register("userName")}
            className={formErrors.userName ? "border-red-500" : ""}
          />
          {formErrors.userName && (
            <p className="text-sm text-red-500">
              {formErrors.userName.message}
            </p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="Enter email address"
            {...form.register("email")}
            className={formErrors.email ? "border-red-500" : ""}
          />
          {formErrors.email && (
            <p className="text-sm text-red-500">
              {formErrors.email.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Password */}
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Enter password"
            {...form.register("password")}
            className={formErrors.password ? "border-red-500" : ""}
          />
          {formErrors.password && (
            <p className="text-sm text-red-500">
              {formErrors.password.message}
            </p>
          )}
        </div>

        {/* Gender */}
        <div className="space-y-2">
          <Label htmlFor="gender">Gender</Label>
          <Select 
            {...form.register("gender")}
            onValueChange={(value) => form.setValue("gender", value)}
          >
            <SelectTrigger className={formErrors.gender ? "border-red-500" : ""}>
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Male">Male</SelectItem>
              <SelectItem value="Female">Female</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
              <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
            </SelectContent>
          </Select>
          {formErrors.gender && (
            <p className="text-sm text-red-500">
              {formErrors.gender.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Phone Number */}
        <div className="space-y-2">
          <Label htmlFor="phoneNumber">Phone Number</Label>
          <Input
            id="phoneNumber"
            placeholder="Enter phone number"
            {...form.register("phoneNumber")}
            className={formErrors.phoneNumber ? "border-red-500" : ""}
          />
          {formErrors.phoneNumber && (
            <p className="text-sm text-red-500">
              {formErrors.phoneNumber.message}
            </p>
          )}
        </div>

        {/* Created By */}
        <div className="space-y-2">
          <Label htmlFor="createdBy">Created By</Label>
          <Input
            id="createdBy"
            placeholder="Enter creator name"
            {...form.register("createdBy")}
            className={formErrors.createdBy ? "border-red-500" : ""}
          />
          {formErrors.createdBy && (
            <p className="text-sm text-red-500">
              {formErrors.createdBy.message}
            </p>
          )}
        </div>
      </div>

      {/* Redirect */}
      <div className="space-y-2">
        <Label htmlFor="redirect">Redirect URL</Label>
        <Input
          id="redirect"
          placeholder="Enter redirect URL"
          {...form.register("redirect")}
          className={formErrors.redirect ? "border-red-500" : ""}
        />
        {formErrors.redirect && (
          <p className="text-sm text-red-500">
            {formErrors.redirect.message}
          </p>
        )}
      </div>

      {/* Checkboxes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="isAdmin"
            checked={form.watch("isAdmin")}
            onCheckedChange={handleIsAdminChange}
          />
          <Label htmlFor="isAdmin">Is Admin</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="twoFactorEnabled"
            checked={form.watch("twoFactorEnabled")}
            onCheckedChange={handleTwoFactorChange}
          />
          <Label htmlFor="twoFactorEnabled">Two Factor Authentication</Label>
        </div>
      </div>

      {/* Extension Fields */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">Extension Fields</Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="extenstion1">Extension 1</Label>
            <Input
              id="extenstion1"
              placeholder="Extension field 1"
              {...form.register("extenstion1")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="extenstion2">Extension 2</Label>
            <Input
              id="extenstion2"
              placeholder="Extension field 2"
              {...form.register("extenstion2")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="extenstion3">Extension 3</Label>
            <Input
              id="extenstion3"
              placeholder="Extension field 3"
              {...form.register("extenstion3")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="extenstion4">Extension 4</Label>
            <Input
              id="extenstion4"
              placeholder="Extension field 4"
              {...form.register("extenstion4")}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="extenstion5">Extension 5</Label>
          <Input
            id="extenstion5"
            placeholder="Extension field 5"
            {...form.register("extenstion5")}
          />
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end space-x-2 pt-6">
        <Button 
          type="button" 
          variant="outline" 
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={isLoading}
        >
          {isLoading ? "Saving..." : mode === "create" ? "Create User" : "Update User"}
        </Button>
      </div>
    </form>
  )
}
