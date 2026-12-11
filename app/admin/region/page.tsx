"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Plus, Edit, Trash2, MapPin } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ReusableDataTable } from "@/components/ui/reusable-data-table"
import { ColumnDef } from "@tanstack/react-table"
import { useBaseCrudOperations, createEntityConfig } from "@/config/FormMethods/ModelOperations"
import RegionForm from "@/components/forms/admin-setups/region/regionform"
import { Region } from "@/types/region"
import { useFormOperations } from "@/config/FormMethods/UseFormOperations"
import { useState } from "react"

export default function RegionPage() {
  const [selectedRows, setSelectedRows] = useState<Region[]>([])
  // Create entity config for region management
  const config = createEntityConfig("Region", "region", {
    autoLoad: true,
  })

  // Create simple form operations
  const formOperations = useFormOperations<Region>()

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
    data: selectedRegion,
    setData: setSelectedRegion,
    collection: regions,
    handleSave,
    form
  } = useBaseCrudOperations<Region>({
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
    setSelectedRegion(selectedRegion)
    handleEditRecord()
  }

  const handleDelete = () => {
    setSelectedRegion(selectedRegion)
    handleDeleteRecord()
  }

  // Handle row selection
  const handleSelectionChange = (selectedRegions: Region[]) => {
    setSelectedRegion(selectedRegions[0])
    setSelectedRows(selectedRegions)
  }

  // Table columns without actions (handled by selection and header buttons)
  const columns: ColumnDef<Region>[] = [
    {
      accessorKey: "code",
      header: "Code",
      cell: ({ row }) => {
        const code = row.getValue("code") as string
        return (
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-blue-600" />
            <span className="font-medium">{code}</span>
          </div>
        )
      },
    },
    {
      accessorKey: "name",
      header: "Region Name",
    },
    {
      accessorKey: "description",
      header: "Description",
    },
    {
      accessorKey: "country.name",
      header: "Country",
      cell: ({ row }) => {
        const region = row.original
        return (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {region.country?.code}
            </span>
            <span>{region.country?.name || "Loading..."}</span>
          </div>
        )
      },
    },
    {
      accessorKey: "createdDate",
      header: "Created Date",
      cell: ({ row }) => {
        const date = row.getValue("createdDate") as string
        return date ? new Date(date).toLocaleDateString() : "-"
      },
    },
  ]

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Regions
          </h1>
          <p className="text-muted-foreground">
            Create and manage regions within countries.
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
            Add Region
          </Button>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle>Regions List</CardTitle>
          <CardDescription>
            View and manage all regions organized by country.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReusableDataTable
            columns={columns}
            data={regions}
            searchKey="name"
            searchPlaceholder="Search regions..."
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
          <RegionForm
            initialData={selectedRegion}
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
