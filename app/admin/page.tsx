"use client"

import React from "react"
import { AdvancedTable, TableColumn } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontal, Edit, Trash2, Shield, Users, BarChart3 } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

// User data type for admin management
interface User {
  id: number
  name: string
  email: string
  role: string
  status: 'active' | 'inactive' | 'pending'
  lastLogin: string
  createdAt: string
  permissions: number
  [key: string]: unknown
}

// Sample user data for admin management
const adminUsers: User[] = [
  {
    id: 1,
    name: "John Doe",
    email: "john.doe@company.com",
    role: "Super Admin",
    status: "active",
    lastLogin: "2024-08-04",
    createdAt: "2023-12-01",
    permissions: 15
  },
  {
    id: 2,
    name: "Jane Smith",
    email: "jane.smith@company.com",
    role: "Admin",
    status: "active",
    lastLogin: "2024-08-03",
    createdAt: "2023-11-15",
    permissions: 12
  },
  {
    id: 3,
    name: "Bob Johnson",
    email: "bob.johnson@company.com",
    role: "Moderator",
    status: "inactive",
    lastLogin: "2024-07-28",
    createdAt: "2023-10-20",
    permissions: 8
  },
  {
    id: 4,
    name: "Alice Brown",
    email: "alice.brown@company.com",
    role: "Editor",
    status: "pending",
    lastLogin: "Never",
    createdAt: "2024-08-01",
    permissions: 5
  },
  {
    id: 5,
    name: "Charlie Wilson",
    email: "charlie.wilson@company.com",
    role: "Viewer",
    status: "active",
    lastLogin: "2024-08-02",
    createdAt: "2024-01-15",
    permissions: 2
  },
  {
    id: 6,
    name: "Diana Prince",
    email: "diana.prince@company.com",
    role: "Admin",
    status: "active",
    lastLogin: "2024-08-04",
    createdAt: "2023-09-10",
    permissions: 13
  }
]

export default function AdminPage() {
  const [loading, setLoading] = React.useState(false)
  const [selectedRowKeys, setSelectedRowKeys] = React.useState<(string | number)[]>([])
  const [currentPage, setCurrentPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)

  // Define table columns for user management
  const columns: TableColumn<User>[] = [
    {
      key: 'name',
      title: 'Name',
      dataIndex: 'name',
      sortable: true,
      width: 200,
    },
    {
      key: 'email',
      title: 'Email',
      dataIndex: 'email',
      sortable: true,
      width: 250,
    },
    {
      key: 'role',
      title: 'Role',
      dataIndex: 'role',
      sortable: true,
      width: 140,
      render: (value: unknown) => {
        const role = String(value)
        return (
          <Badge 
            variant={
              role === 'Super Admin' ? 'default' : 
              role === 'Admin' ? 'secondary' : 
              'outline'
            }
          >
            {role}
          </Badge>
        )
      },
    },
    {
      key: 'status',
      title: 'Status',
      dataIndex: 'status',
      sortable: true,
      width: 120,
      render: (value: unknown) => {
        const status = String(value)
        return (
          <Badge 
            variant={
              status === 'active' ? 'default' : 
              status === 'inactive' ? 'destructive' : 
              'secondary'
            }
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
        )
      },
    },
    {
      key: 'permissions',
      title: 'Permissions',
      dataIndex: 'permissions',
      sortable: true,
      width: 120,
      render: (value: unknown) => (
        <div className="flex items-center gap-1">
          <Shield className="h-3 w-3" />
          <span>{String(value)}</span>
        </div>
      ),
    },
    {
      key: 'lastLogin',
      title: 'Last Login',
      dataIndex: 'lastLogin',
      sortable: true,
      width: 150,
      render: (value: unknown) => {
        const dateStr = String(value)
        if (dateStr === 'Never') return <span className="text-muted-foreground">Never</span>
        return new Date(dateStr).toLocaleDateString()
      },
    },
    {
      key: 'createdAt',
      title: 'Created',
      dataIndex: 'createdAt',
      sortable: true,
      width: 150,
      render: (value: unknown) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'actions',
      title: 'Actions',
      width: 80,
      render: (_, record: User) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleEditUser(record.id)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit User
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleViewProfile(record.id)}>
              <Users className="mr-2 h-4 w-4" />
              View Profile
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => handleDeleteUser(record.id)}
              className="text-red-600"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete User
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  const handleRefresh = () => {
    setLoading(true)
    // Simulate API call to refresh user data
    setTimeout(() => {
      setLoading(false)
      console.log('User data refreshed')
    }, 1500)
  }

  const handleExport = () => {
    console.log('Exporting user data...', selectedRowKeys)
    // Implement CSV/Excel export logic
    const selectedUsers = adminUsers.filter(user => selectedRowKeys.includes(user.id))
    console.log('Selected users for export:', selectedUsers)
  }

  const handleSelectionChange = (newSelectedRowKeys: (string | number)[], selectedRows: User[]) => {
    setSelectedRowKeys(newSelectedRowKeys)
    console.log('Selected users:', selectedRows)
  }

  const handlePageChange = (page: number, newPageSize: number) => {
    setCurrentPage(page)
    setPageSize(newPageSize)
    console.log('Page changed:', page, newPageSize)
  }

  const handleEditUser = (userId: number) => {
    console.log('Edit user:', userId)
    // Implement edit user logic
  }

  const handleViewProfile = (userId: number) => {
    console.log('View profile:', userId)
    // Implement view profile logic
  }

  const handleDeleteUser = (userId: number) => {
    console.log('Delete user:', userId)
    // Implement delete user logic with confirmation
  }

  const handleBulkAction = () => {
    console.log('Bulk action on selected users:', selectedRowKeys)
    // Implement bulk operations (delete, status change, etc.)
  }

  const stats = {
    totalUsers: adminUsers.length,
    activeUsers: adminUsers.filter(u => u.status === 'active').length,
    pendingUsers: adminUsers.filter(u => u.status === 'pending').length,
    adminUsers: adminUsers.filter(u => u.role.includes('Admin')).length,
  }

  return (
    <div className="px-4 lg:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          Manage users, permissions, and system administration tasks.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              All registered users
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeUsers}</div>
            <p className="text-xs text-muted-foreground">
              Currently active users
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingUsers}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting approval
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Administrators</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.adminUsers}</div>
            <p className="text-xs text-muted-foreground">
              Admin level users
            </p>
          </CardContent>
        </Card>
      </div>

      {/* User Management Table */}
      <div className="space-y-4">
        <AdvancedTable<User>
          columns={columns}
          data={adminUsers}
          loading={loading}
          searchable
          exportable
          refreshable
          onRefresh={handleRefresh}
          onExport={handleExport}
          title="User Management"
          rowSelection={{
            type: 'checkbox',
            selectedRowKeys,
            onChange: handleSelectionChange,
          }}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: adminUsers.length,
            showSizeChanger: true,
            showQuickJumper: false,
            onChange: handlePageChange,
          }}
          onRow={(record) => ({
            onClick: () => console.log('User selected:', record.name),
            onDoubleClick: () => handleViewProfile(record.id),
            style: { cursor: 'pointer' },
          })}
          footer={
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">
                {selectedRowKeys.length > 0 
                  ? `${selectedRowKeys.length} user(s) selected` 
                  : `${adminUsers.length} total users`
                }
              </span>
              <div className="space-x-2">
                <Button 
                  size="sm" 
                  variant="outline"
                  disabled={selectedRowKeys.length === 0}
                  onClick={handleBulkAction}
                >
                  Bulk Actions
                </Button>
                <Button 
                  size="sm"
                  onClick={() => console.log('Add new user')}
                >
                  Add User
                </Button>
              </div>
            </div>
          }
        />
      </div>
    </div>
  )
}
