# Quick Start: Column Widths in ReusableDataTable

## The Simple Way - Define Widths in Column Definitions

Just add `size: number` to your column definitions:

```tsx
import { ColumnDef } from "@tanstack/react-table"
import { ReusableDataTable } from "@/components/ui/reusable-data-table"

// Your data type
interface User {
  id: string
  name: string
  email: string
  role: string
  status: string
}

// ✅ DEFINE COLUMN WIDTHS HERE
const columns: ColumnDef<User>[] = [
  {
    accessorKey: "id",
    header: "ID", 
    size: 80,           // 80px wide
  },
  {
    accessorKey: "name",
    header: "Name",
    size: 200,          // 200px wide
  },
  {
    accessorKey: "email", 
    header: "Email",
    size: 250,          // 250px wide
  },
  {
    accessorKey: "role",
    header: "Role", 
    size: 150,          // 150px wide
  },
  {
    accessorKey: "status",
    header: "Status",
    size: 100,          // 100px wide
  },
]

// ✅ USE THE COLUMNS
export function UserTable() {
  const users: User[] = [
    // your data...
  ]

  return (
    <ReusableDataTable
      columns={columns}        // Columns with widths defined
      data={users}
      enableColumnResizing={true}  // Optional: allow resizing
      searchKey="name"
    />
  )
}
```

## That's It! 

- **`size: number`** sets the column width in pixels
- **`enableColumnResizing={true}`** allows users to drag and resize columns
- **`enableColumnResizing={false}`** keeps columns at fixed widths

## Optional: Min/Max Constraints

```tsx
{
  accessorKey: "description",
  header: "Description",
  size: 300,        // Initial width
  minSize: 200,     // Minimum width when resizing
  maxSize: 500,     // Maximum width when resizing
}
```

## Common Width Patterns

```tsx
// Narrow columns
size: 80,     // ID, checkboxes, icons
size: 100,    // Status, priority

// Medium columns  
size: 150,    // Names, categories
size: 180,    // Roles, departments

// Wide columns
size: 250,    // Email addresses
size: 300,    // Descriptions, notes
```
