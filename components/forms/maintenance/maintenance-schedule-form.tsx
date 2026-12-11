"use client"

import React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { MaintenanceScheduleFormData, MaintenanceFormProps } from "@/types/maintenance"

const maintenanceSchema = z.object({
  weaponId: z.string().min(1, "Weapon selection is required"),
  maintenanceType: z.enum(["routine", "preventive", "corrective", "emergency"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  scheduledDate: z.date({
    message: "Scheduled date is required",
  }),
  dueDate: z.date({
    message: "Due date is required",
  }),
  assignedTechnician: z.string().optional(),
  description: z.string().min(10, "Description must be at least 10 characters"),
  estimatedDuration: z.number().min(0.5, "Duration must be at least 0.5 hours"),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof maintenanceSchema>

export function MaintenanceScheduleForm({ onSuccess, id }: MaintenanceFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(maintenanceSchema),
    defaultValues: {
      weaponId: "",
      maintenanceType: "routine",
      priority: "medium",
      scheduledDate: undefined,
      dueDate: undefined,
      assignedTechnician: "",
      description: "",
      estimatedDuration: 2,
      notes: "",
    },
  })

  const onSubmit = async (values: FormValues) => {
    try {
      const formattedValues: MaintenanceScheduleFormData = {
        ...values,
        scheduledDate: values.scheduledDate.toISOString(),
        dueDate: values.dueDate.toISOString(),
      }

      // This would typically call the maintenance service
      console.log("Submitting maintenance schedule:", formattedValues)
      
      if (onSuccess) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onSuccess(formattedValues as any)
      }
    } catch (error) {
      console.error("Error submitting maintenance schedule:", error)
    }
  }

  return (
    <Form {...form}>
      <form 
        id={id}
        onSubmit={form.handleSubmit(onSubmit)} 
        className="space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Weapon Selection */}
          <FormField
            control={form.control}
            name="weaponId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Weapon</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-white/40 border-white/50 backdrop-blur-sm focus:bg-white/50">
                      <SelectValue placeholder="Select weapon" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="w1">AR-2024-001 - M4A1 Carbine</SelectItem>
                    <SelectItem value="w2">AR-2024-002 - M16A4</SelectItem>
                    <SelectItem value="w3">AR-2024-003 - M249 SAW</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Maintenance Type */}
          <FormField
            control={form.control}
            name="maintenanceType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Maintenance Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-white/40 border-white/50 backdrop-blur-sm focus:bg-white/50">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="routine">Routine</SelectItem>
                    <SelectItem value="preventive">Preventive</SelectItem>
                    <SelectItem value="corrective">Corrective</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Priority */}
          <FormField
            control={form.control}
            name="priority"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Priority</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-white/40 border-white/50 backdrop-blur-sm focus:bg-white/50">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Assigned Technician */}
          <FormField
            control={form.control}
            name="assignedTechnician"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Assigned Technician</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-white/40 border-white/50 backdrop-blur-sm focus:bg-white/50">
                      <SelectValue placeholder="Select technician" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="John Smith">John Smith</SelectItem>
                    <SelectItem value="Mike Johnson">Mike Johnson</SelectItem>
                    <SelectItem value="Sarah Wilson">Sarah Wilson</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Scheduled Date */}
          <FormField
            control={form.control}
            name="scheduledDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Scheduled Date</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "bg-white/40 border-white/50 backdrop-blur-sm focus:bg-white/50 pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) =>
                        date < new Date()
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Due Date */}
          <FormField
            control={form.control}
            name="dueDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Due Date</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "bg-white/40 border-white/50 backdrop-blur-sm focus:bg-white/50 pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) =>
                        date < new Date()
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Estimated Duration */}
        <FormField
          control={form.control}
          name="estimatedDuration"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Estimated Duration (hours)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="0.5"
                  min="0.5"
                  placeholder="2.0"
                  {...field}
                  onChange={(e) => field.onChange(parseFloat(e.target.value))}
                  className="bg-white/40 border-white/50 backdrop-blur-sm focus:bg-white/50"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Description */}
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Describe the maintenance work to be performed..."
                  className="bg-white/40 border-white/50 backdrop-blur-sm focus:bg-white/50"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Notes */}
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Additional Notes (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Any additional notes or special instructions..."
                  className="bg-white/40 border-white/50 backdrop-blur-sm focus:bg-white/50"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>
    </Form>
  )
}
