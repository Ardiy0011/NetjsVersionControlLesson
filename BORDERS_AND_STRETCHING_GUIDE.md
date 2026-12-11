# Column Borders & Stretching Features

## New Features Added

### 🎨 **Vertical Column Borders**
- All columns now have vertical borders to clearly separate content
- Borders are applied using Tailwind's `border-r border-border` classes
- Last column doesn't have a right border to avoid double borders with table edge

### 📏 **Automatic Column Stretching**
- When columns are few and total width is small, they automatically stretch to fill the table
- Controlled by the `stretchColumns` prop (default: `true`)
- Only activates when total column width is less than 800px threshold

## Usage

### Basic Usage (Borders Always Enabled)
```tsx
<ReusableDataTable
  columns={columns}
  data={data}
  // Borders are automatically included
/>
```

### Control Column Stretching
```tsx
// Enable auto-stretching (default)
<ReusableDataTable
  columns={columns}
  data={data}
  stretchColumns={true}        // Auto-stretch when few columns
  enableColumnResizing={false} // Fixed widths
/>

// Disable stretching
<ReusableDataTable
  columns={columns}
  data={data}
  stretchColumns={false}       // Always use defined widths
/>

// Resizable columns (auto-disables stretching)
<ReusableDataTable
  columns={columns}
  data={data}
  enableColumnResizing={true}  // User can resize, no auto-stretching
/>
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `stretchColumns` | `boolean` | `true` | Auto-stretch columns when total width < 800px |

## Behavior

### Column Stretching Logic:
1. **Disabled when `enableColumnResizing={true}`** - User control takes precedence
2. **Disabled when `stretchColumns={false}`** - Explicitly disabled
3. **Calculates total column width** - Sums all column `size` values
4. **Stretches if total < 800px** - Uses CSS `table-layout: auto`
5. **Fixed layout otherwise** - Uses CSS `table-layout: fixed`

### Border Implementation:
- Uses `border-separate border-spacing-0` for clean border control
- Each cell gets `border-r border-border` except the last column
- Consistent across headers and data cells
- Works with existing table styling

## Examples

### Few Columns (Will Stretch)
```tsx
const columns = [
  { accessorKey: "id", header: "ID", size: 80 },
  { accessorKey: "name", header: "Name", size: 200 },
  { accessorKey: "status", header: "Status", size: 120 },
]
// Total: 400px < 800px → Will stretch to fill table
```

### Many Columns (Won't Stretch)
```tsx
const columns = [
  { accessorKey: "id", header: "ID", size: 80 },
  { accessorKey: "firstName", header: "First Name", size: 120 },
  { accessorKey: "lastName", header: "Last Name", size: 120 },
  { accessorKey: "email", header: "Email", size: 200 },
  { accessorKey: "phone", header: "Phone", size: 130 },
  { accessorKey: "department", header: "Department", size: 120 },
  { accessorKey: "position", header: "Position", size: 150 },
  // ... more columns
]
// Total: >800px → Will use defined widths
```

## CSS Classes Used

- `border-separate border-spacing-0` - Clean border control
- `border-r border-border` - Right border on cells
- `border-r-0` - Remove border on last column
- Table layout switches between `auto` (stretching) and `fixed` (precise control)

## Compatibility

- Works with all existing features (search, pagination, selection, etc.)
- Maintains responsiveness
- Compatible with custom styling
- Works with both light and dark themes
