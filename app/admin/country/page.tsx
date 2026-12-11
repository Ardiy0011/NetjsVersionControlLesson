"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Plus, Edit, Trash2 } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ReusableDataTable } from "@/components/ui/reusable-data-table"
import { ColumnDef } from "@tanstack/react-table"
import { useBaseCrudOperations, createEntityConfig } from "@/config/FormMethods/ModelOperations"
import CountryForm from "@/components/forms/admin-setups/country/countryform"
import { Country } from "@/types/country"
import { useFormOperations } from "@/config/FormMethods/UseFormOperations"
import { useState } from "react"

// Mock data for demonstration

export default function CountryPage() {
  //const [countries, setCountries] = useState(mockCountries)
  const [selectedRows, setSelectedRows] = useState<Country[]>([])

  // Create entity config for country management
  const config = createEntityConfig("Country", "country", {
    autoLoad: true, // We manage the data manually for this example
  })

  // Create simple form operations (you could also extract this to a hook)
  const formOperations = useFormOperations<Country>()

  // Use base CRUD operations for the entire page
  const {
    handleNewRecord,
    handleEditRecord,
    handleDeleteRecord,
    modalOpen,
    setModalOpen,
    modalTitle,
    formMode,
    isLoading,
    data: selectedCountry,
    setData: setSelectedCountry,
    collection: countries,
    handleSave,
    form
  } = useBaseCrudOperations<Country>({
    config,
    formOperations,
  })

  // Override default behaviors for our custom implementation
  const handleCreate = () => {
    formOperations.resetForm();
    handleSelectionChange([]);
    handleNewRecord()
  }

  const handleEdit = () => {
    setSelectedCountry(selectedCountry)
    handleEditRecord()
  }

  const handleDelete = () => {
    setSelectedCountry(selectedCountry)
    handleDeleteRecord()
  }



  // Handle row selection
  const handleSelectionChange = (selectedCountries: Country[]) => {
    setSelectedCountry(selectedCountries[0])
    setSelectedRows(selectedCountries)
  }

  // Table columns without actions and selection (handled by ReusableDataTable)
  const columns: ColumnDef<Country>[] = [
    {
      accessorKey: "code",
      header: "Code",
    },
    {
      accessorKey: "name",
      header: "Name",
    },
    {
      accessorKey: "description",
      header: "Description",
    },
    {
      accessorKey: "currencyId",
      header: "Currency",
    },
   
  ]

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Country
          </h1>
          <p className="text-muted-foreground">
            Create and manage countries.
            {selectedRows.length > 0 && (
              <span className="ml-2 text-blue-600">
                ({selectedRows.length} selected)
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => selectedRows.length === 1 && handleEdit()} 
            className="gap-2" 
            disabled={isLoading || selectedRows.length !== 1}
            variant="outline"
          >
            <Edit className="h-4 w-4" />
            Edit
          </Button>
          <Button 
            onClick={() => selectedRows.length === 1 && handleDelete()} 
            className="gap-2" 
            disabled={isLoading || selectedRows.length !== 1}
            variant="destructive"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
          <Button onClick={handleCreate} className="gap-2" disabled={isLoading}>
            <Plus className="h-4 w-4" />
            Add Country
          </Button>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle>Countries List</CardTitle>
          <CardDescription>
            View and manage all countries.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReusableDataTable
            columns={columns}
            data={countries}
            searchKey="name"
            searchPlaceholder="Search countries..."
            enableSearch={true}
            enableColumnVisibility={true}
            enablePagination={true}
            pageSize={10}
            enableRowSelection={true}
            selectionMode="single"
            selectedRows={selectedRows}
            onSelectionChange={handleSelectionChange}
            rowIdAccessor="id"
          />
        </CardContent>
      </Card>

      {/* Modal with Base CRUD Integration */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{modalTitle}</DialogTitle>
          </DialogHeader>
          <CountryForm
            initialData={selectedCountry}
            mode={formMode === "new" ? "create" : "edit"}
            onSubmit={handleSave}
            onCancel={() => setModalOpen(false)}
            form={form}
            isLoading={isLoading}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
