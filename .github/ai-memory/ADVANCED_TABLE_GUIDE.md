# Advanced Table Component

The enhanced table component provides powerful features for data display and interaction.

## Features

### 🚀 Core Features
- **Sorting**: Click column headers to sort data (ascending, descending, none)
- **Search**: Global search across all columns
- **Row Selection**: Single or multiple row selection with checkboxes
- **Pagination**: Navigate through large datasets with customizable page sizes
- **Loading States**: Built-in loading indicators
- **Export**: Export data functionality
- **Refresh**: Reload data with refresh button

### 🎨 Advanced Features
- **Custom Renderers**: Render custom content in cells (badges, buttons, etc.)
- **Responsive Design**: Horizontal scrolling for wide tables
- **Toolbar**: Search, filters, and action buttons
- **Footer**: Custom footer content
- **Row Actions**: Click and double-click handlers
- **Bulk Operations**: Perform actions on selected rows

## Basic Usage

```tsx
import { AdvancedTable, TableColumn } from "@/components/ui/table"

interface DataType {
  id: number
  name: string
  email: string
  [key: string]: unknown // Required for TableData constraint
}

const columns: TableColumn<DataType>[] = [
  {
    key: 'name',
    title: 'Name',
    dataIndex: 'name',
    sortable: true,
  },
  {
    key: 'email',
    title: 'Email',
    dataIndex: 'email',
    sortable: true,
  },
]

const data: DataType[] = [
  { id: 1, name: 'John Doe', email: 'john@example.com' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
]

function MyTable() {
  return (
    <AdvancedTable
      columns={columns}
      data={data}
      searchable
      pagination={{
        current: 1,
        pageSize: 10,
        total: data.length,
      }}
    />
  )
}
```

## Column Configuration

```tsx
const columns: TableColumn<DataType>[] = [
  {
    key: 'status',
    title: 'Status',
    dataIndex: 'status',
    sortable: true,
    width: 120,
    render: (value) => (
      <Badge variant={value === 'active' ? 'default' : 'secondary'}>
        {String(value)}
      </Badge>
    ),
  },
  {
    key: 'actions',
    title: 'Actions',
    width: 100,
    render: (_, record) => (
      <Button onClick={() => handleEdit(record)}>
        Edit
      </Button>
    ),
  },
]
```

## Row Selection

```tsx
const [selectedRowKeys, setSelectedRowKeys] = useState<(string | number)[]>([])

<AdvancedTable
  // ... other props
  rowSelection={{
    type: 'checkbox',
    selectedRowKeys,
    onChange: (keys, rows) => {
      setSelectedRowKeys(keys)
      console.log('Selected:', rows)
    },
  }}
/>
```

## Pagination

```tsx
<AdvancedTable
  // ... other props
  pagination={{
    current: 1,
    pageSize: 10,
    total: 100,
    showSizeChanger: true,
    showQuickJumper: true,
    onChange: (page, size) => {
      console.log('Page changed:', page, size)
    },
  }}
/>
```

## Custom Toolbar

```tsx
<AdvancedTable
  // ... other props
  searchable
  exportable
  refreshable
  onExport={() => console.log('Export clicked')}
  onRefresh={() => console.log('Refresh clicked')}
  title="My Data Table"
/>
```

## Row Interactions

```tsx
<AdvancedTable
  // ... other props
  onRow={(record, index) => ({
    onClick: () => console.log('Row clicked:', record),
    onDoubleClick: () => console.log('Row double-clicked:', record),
    style: { cursor: 'pointer' },
  })}
/>
```

## Complete Example

See `components/advanced-table-example.tsx` for a full working example with all features demonstrated.

## Props Reference

### AdvancedTableProps<T>

| Prop | Type | Description |
|------|------|-------------|
| `columns` | `TableColumn<T>[]` | Column definitions |
| `data` | `T[]` | Data array |
| `loading` | `boolean` | Show loading state |
| `searchable` | `boolean` | Enable global search |
| `exportable` | `boolean` | Show export button |
| `refreshable` | `boolean` | Show refresh button |
| `title` | `ReactNode` | Table title |
| `footer` | `ReactNode` | Custom footer content |
| `pagination` | `object` | Pagination configuration |
| `rowSelection` | `object` | Row selection configuration |
| `onRow` | `function` | Row event handlers |

### TableColumn<T>

| Prop | Type | Description |
|------|------|-------------|
| `key` | `string` | Unique column key |
| `title` | `string` | Column header text |
| `dataIndex` | `string` | Data field name |
| `sortable` | `boolean` | Enable sorting |
| `width` | `number\|string` | Column width |
| `render` | `function` | Custom cell renderer |
| `sorter` | `function` | Custom sort function |

## Styling

The table uses Tailwind CSS classes and can be customized using the `className` prop. All components are built with the shadcn/ui design system.
