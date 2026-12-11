"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Plus, Edit, Trash2 } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ReusableDataTable } from "@/components/ui/reusable-data-table"
import { ColumnDef } from "@tanstack/react-table"
import { useBaseCrudOperations, createEntityConfig } from "@/config/FormMethods/ModelOperations"
import CategoryForm from "@/components/forms/admin-setups/category/categoryform"
import { Category } from "@/types/category"
import { useFormOperations } from "@/config/FormMethods/UseFormOperations"
import { useState } from "react"

export default function CategoryPage() {
  const [selectedRows, setSelectedRows] = useState<Category[]>([])
  // Create entity config for category management
  const config = createEntityConfig("Category", "category", {
    autoLoad: true,
  })

  // Create simple form operations
  const formOperations = useFormOperations<Category>()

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
    data: selectedCategory,
    setData: setSelectedCategory,
    collection: categories,
    handleSave,
    form
  } = useBaseCrudOperations<Category>({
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
    setSelectedCategory(selectedCategory)
    handleEditRecord()
  }

  const handleDelete = () => {
    setSelectedCategory(selectedCategory)
    handleDeleteRecord()
  }

  // Handle row selection
  const handleSelectionChange = (selectedCategories: Category[]) => {
    setSelectedCategory(selectedCategories[0])
    setSelectedRows(selectedCategories)
  }

  // Table columns without actions (handled by selection and header buttons)
  const columns: ColumnDef<Category>[] = [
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
      accessorKey: "svgIcon",
      header: "SVG Icon",
      cell: ({ row }) => {
        const svgIcon = row.getValue("svgIcon") as string
        return (
          <div className="max-w-xs truncate" title={svgIcon}>
            {svgIcon}
          </div>
        )
      },
    },
  ]

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Category
          </h1>
          <p className="text-muted-foreground">
            Create and manage categories.
            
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
            Add Category
          </Button>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle>Categories List</CardTitle>
          <CardDescription>
            View and manage all categories.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReusableDataTable
            columns={columns}
            data={categories}
            searchKey="name"
            searchPlaceholder="Search categories..."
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
          <CategoryForm
            initialData={selectedCategory}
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
