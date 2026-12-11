# Column Width Features Guide

This guide explains how to use the new column width and resizing features in the ReusableDataTable component.

## Overview

The ReusableDataTable now supports:
- **Column Resizing**: Users can drag column borders to resize columns
- **Default Column Width**: Set a default width for all columns
- **Min/Max Width Constraints**: Control the minimum and maximum width of columns
- **Predefined Column Widths**: Set specific widths for individual columns

## Props

### Column Width Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `enableColumnResizing` | `boolean` | `false` | Enables column resizing functionality |
| `defaultColumnWidth` | `number` | `150` | Default width for columns (in pixels) |
| `minColumnWidth` | `number` | `50` | Minimum allowed column width (in pixels) |
| `maxColumnWidth` | `number` | `500` | Maximum allowed column width (in pixels) |
| `columnWidths` | `Record<string, number>` | `{}` | Initial widths for specific columns |

## Usage Examples

### 1. Basic Column Resizing

```tsx
<ReusableDataTable
  columns={columns}
  data={data}
  enableColumnResizing={true}
  defaultColumnWidth={150}
  minColumnWidth={50}
  maxColumnWidth={400}
/>
```

### 2. Predefined Column Widths (Non-Resizable)

```tsx
<ReusableDataTable
  columns={columns}
  data={data}
  enableColumnResizing={false}
  columnWidths={{
    name: 200,
    email: 300,
    role: 150,
    status: 100
  }}
/>
```

### 3. Resizable with Initial Widths

```tsx
<ReusableDataTable
  columns={columns}
  data={data}
  enableColumnResizing={true}
  defaultColumnWidth={160}
  minColumnWidth={80}
  maxColumnWidth={500}
  columnWidths={{
    name: 200,
    email: 300,
    role: 180,
    department: 160,
    status: 100
  }}
/>
```

### 4. Column Definition with Sizes

You can also set column sizes directly in the column definition:

```tsx
const columns: ColumnDef<DataType>[] = [
  {
    accessorKey: "name",
    header: "Name",
    size: 200, // This column will be 200px wide
  },
  {
    accessorKey: "email",
    header: "Email", 
    size: 250, // This column will be 250px wide
  },
  // ... other columns
]
```

## Features

### Column Resizing

When `enableColumnResizing` is true:
- Users can hover over column borders to see a resize cursor
- Dragging the border will resize the column
- The resize handle appears as a thin line on the right edge of each header
- Active resizing is indicated by a blue highlight
- Mouse and touch events are supported

### Width Constraints

- `minColumnWidth`: Prevents columns from being resized below this width
- `maxColumnWidth`: Prevents columns from being resized above this width
- `defaultColumnWidth`: Applied to columns that don't have explicit sizes

### Initial Column Widths

Column widths are applied in this priority order:
1. Column definition `size` property
2. `columnWidths` prop for specific columns
3. `defaultColumnWidth` for remaining columns

## Styling

The resizing handle uses these CSS classes:
- Base: `absolute right-0 top-0 h-full w-1 cursor-col-resize bg-transparent`
- Hover: `hover:bg-blue-500`
- Active: `bg-blue-500` (when resizing)

## Browser Support

- Modern browsers with CSS flexbox support
- Touch devices for mobile resizing
- Requires React 16.8+ for hooks support

## Performance Considerations

- Column resizing is optimized with `columnResizeMode: 'onChange'`
- Width calculations are memoized by React Table
- Large datasets work well with the resizing feature

## Examples

See the complete examples in `/examples/ColumnWidthExample.tsx` for different use cases and configurations.
