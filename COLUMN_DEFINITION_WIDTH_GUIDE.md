# Column Width Configuration Guide

## How to Set Column Widths in Column Definitions

The most straightforward way to set column widths is directly in your column definitions using the `size` property.

## Basic Column Definition with Widths

```tsx
import { ColumnDef } from "@tanstack/react-table"

// Your data type
interface User {
  id: string
  name: string
  email: string
  role: string
  department: string
  status: 'active' | 'inactive'
  createdAt: Date
}

// Column definitions with widths
const columns: ColumnDef<User>[] = [
  {
    accessorKey: "name",
    header: "Full Name",
    size: 200,        // 200px width
  },
  {
    accessorKey: "email",
    header: "Email Address", 
    size: 280,        // 280px width - wider for email
  },
  {
    accessorKey: "role",
    header: "Role",
    size: 150,        // 150px width
  },
  {
    accessorKey: "department",
    header: "Department",
    size: 140,        // 140px width
  },
  {
    accessorKey: "status",
    header: "Status",
    size: 100,        // 100px width - narrow for status
    cell: ({ getValue }) => {
      const status = getValue() as string
      return (
        <span className={`px-2 py-1 rounded-full text-xs ${
          status === 'active' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {status}
        </span>
      )
    }
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    size: 120,        // 120px width
    cell: ({ getValue }) => {
      const date = getValue() as Date
      return date.toLocaleDateString()
    }
  }
]
```

## Using the Columns with ReusableDataTable

```tsx
export function MyDataTable() {
  const [users, setUsers] = useState<User[]>([])

  return (
    <ReusableDataTable
      columns={columns}              // Columns with size defined
      data={users}
      enableColumnResizing={true}    // Allow users to resize
      searchKey="name"
      enableSearch={true}
      enablePagination={true}
    />
  )
}
```

## Column Width Properties

### In Column Definition:
- `size: number` - Sets the initial width of the column in pixels
- `minSize: number` - Sets the minimum width (optional)
- `maxSize: number` - Sets the maximum width (optional)

```tsx
{
  accessorKey: "description",
  header: "Description",
  size: 300,           // Initial width: 300px
  minSize: 200,        // Minimum width: 200px  
  maxSize: 500,        // Maximum width: 500px
}
```

## Different Column Width Scenarios

### 1. Fixed Width Columns (Non-resizable)
```tsx
<ReusableDataTable
  columns={columns}
  data={data}
  enableColumnResizing={false}  // Disable resizing
/>
```

### 2. Resizable Columns with Initial Widths
```tsx
<ReusableDataTable
  columns={columns}
  data={data}
  enableColumnResizing={true}   // Enable resizing
  defaultColumnWidth={150}      // Default for columns without size
  minColumnWidth={80}           // Global minimum
  maxColumnWidth={400}          // Global maximum
/>
```

### 3. Mixed Approach (Some Fixed, Some Auto)
```tsx
const mixedColumns: ColumnDef<User>[] = [
  {
    accessorKey: "id",
    header: "ID",
    size: 80,          // Fixed narrow width for ID
  },
  {
    accessorKey: "name", 
    header: "Name",
    // No size specified - will use defaultColumnWidth
  },
  {
    accessorKey: "email",
    header: "Email",
    size: 250,         // Fixed width for email
  },
  {
    accessorKey: "notes",
    header: "Notes", 
    size: 300,         // Wide column for notes
    minSize: 200,      // But allow shrinking to 200px
    maxSize: 600,      // And expanding to 600px
  }
]
```

## Complete Working Example

```tsx
"use client"

import React, { useState } from 'react'
import { ColumnDef } from "@tanstack/react-table"
import { ReusableDataTable } from "@/components/ui/reusable-data-table"

interface Product {
  id: string
  name: string
  category: string
  price: number
  stock: number
  description: string
  status: 'available' | 'discontinued'
}

const productColumns: ColumnDef<Product>[] = [
  {
    accessorKey: "id",
    header: "ID",
    size: 80,
  },
  {
    accessorKey: "name",
    header: "Product Name", 
    size: 200,
  },
  {
    accessorKey: "category",
    header: "Category",
    size: 150,
  },
  {
    accessorKey: "price",
    header: "Price",
    size: 120,
    cell: ({ getValue }) => {
      const price = getValue() as number
      return `$${price.toFixed(2)}`
    }
  },
  {
    accessorKey: "stock",
    header: "Stock",
    size: 100,
  },
  {
    accessorKey: "description", 
    header: "Description",
    size: 300,
    minSize: 200,
    maxSize: 500,
  },
  {
    accessorKey: "status",
    header: "Status",
    size: 120,
    cell: ({ getValue }) => {
      const status = getValue() as string
      return (
        <span className={`px-2 py-1 rounded text-xs ${
          status === 'available' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          {status}
        </span>
      )
    }
  }
]

export function ProductTable() {
  const [products] = useState<Product[]>([
    {
      id: "1",
      name: "Laptop Pro",
      category: "Electronics", 
      price: 1299.99,
      stock: 15,
      description: "High-performance laptop with latest processor",
      status: "available"
    },
    // ... more data
  ])

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Product Management</h2>
      
      <ReusableDataTable
        columns={productColumns}
        data={products}
        enableColumnResizing={true}
        defaultColumnWidth={150}
        searchKey="name"
        enableSearch={true}
        enablePagination={true}
        pageSize={10}
      />
    </div>
  )
}
```

## Key Points

1. **Use `size` in column definition** - This is the primary way to set column widths
2. **Optional `minSize` and `maxSize`** - Control resize limits per column
3. **Global defaults** - Use component props for columns without explicit sizes
4. **Mix and match** - Some columns can have fixed sizes, others can be flexible
5. **Responsive design** - Consider different screen sizes when setting widths

This approach gives you the most control and keeps the width configuration close to the column definition, making it easier to maintain.
