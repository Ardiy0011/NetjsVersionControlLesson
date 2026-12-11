"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Plus, Edit, Trash2 } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ReusableDataTable } from "@/components/ui/reusable-data-table"
import { ColumnDef } from "@tanstack/react-table"
import { useBaseCrudOperations, createEntityConfig } from "@/config/FormMethods/ModelOperations"
import UserForm from "@/components/forms/admin-setups/user/userform"
import { User } from "@/types/user"
import { useFormOperations } from "@/config/FormMethods/UseFormOperations"
import { AUTH } from "@/services/service"
import { useState } from "react"

export default function UserPage() {
  const [selectedRows, setSelectedRows] = useState<User[]>([])

  // Create entity config for user management
  const config = createEntityConfig("User", "user", {
    autoLoad: true,
  })

  // Create simple form operations
  const formOperations = useFormOperations<User>()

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
    data: selectedUser,
    setData: setSelectedUser,
    collection: users,
    handleSave,
    form
  } = useBaseCrudOperations<User>({
    config,
    formOperations,
    initialData: {} as User,
    // Through the same-origin proxy, which attaches the access token server-side.
    // Trailing slash trimmed: the hook joins with `${basePath}/${apiRoute}`.
    basePath: AUTH.replace(/\/$/, "")
  })

  // Override default behaviors for our custom implementation
  const handleCreate = () => {
    formOperations.resetForm();
    handleSelectionChange([]);
    handleNewRecord()
  }

  const handleEdit = () => {
    setSelectedUser(selectedUser)
    handleEditRecord()
  }

  const handleDelete = () => {
    setSelectedUser(selectedUser)
    handleDeleteRecord()
  }

  // Handle row selection
  const handleSelectionChange = (selectedUsers: User[]) => {
    setSelectedUser(selectedUsers[0])
    setSelectedRows(selectedUsers)
  }

  // Table columns without actions (handled by selection and header buttons)
  const columns: ColumnDef<User>[] = [
    {
      accessorKey: "firstName",
      header: "First Name",
    },
    {
      accessorKey: "lastName",
      header: "Last Name",
    },
    {
      accessorKey: "userName",
      header: "Username",
    },
    {
      accessorKey: "email",
      header: "Email",
    },
    {
      accessorKey: "phoneNumber",
      header: "Phone",
    },
    {
      accessorKey: "gender",
      header: "Gender",
    },
    {
      accessorKey: "isAdmin",
      header: "Admin",
      cell: ({ row }) => (
        <span className={`px-2 py-1 rounded-full text-xs ${
          row.getValue("isAdmin") 
            ? "bg-green-100 text-green-800" 
            : "bg-gray-100 text-gray-800"
        }`}>
          {row.getValue("isAdmin") ? "Yes" : "No"}
        </span>
      ),
    },
    {
      accessorKey: "twoFactorEnabled",
      header: "2FA",
      cell: ({ row }) => (
        <span className={`px-2 py-1 rounded-full text-xs ${
          row.getValue("twoFactorEnabled") 
            ? "bg-blue-100 text-blue-800" 
            : "bg-gray-100 text-gray-800"
        }`}>
          {row.getValue("twoFactorEnabled") ? "Enabled" : "Disabled"}
        </span>
      ),
    },
  ]

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground">
            Create and manage system users and their permissions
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
            Add User
          </Button>
        </div>
      </div>

      <Separator />

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Users List</CardTitle>
          <CardDescription>
            View and manage all users in the system.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ReusableDataTable
            columns={columns}
            data={users || []}
            searchKey="userName"
            searchPlaceholder="Search by username..."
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

      {/* User Form Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{modalTitle}</DialogTitle>
          </DialogHeader>
          <UserForm
            initialData={selectedUser}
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
