"use client"

import * as React from "react"
import { ChevronDown, ChevronUp, ChevronsUpDown, Search, Download, RefreshCw } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div
      data-slot="table-container"
      className="relative w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "bg-muted/50 border-t font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "text-foreground h-10 px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("text-muted-foreground mt-4 text-sm", className)}
      {...props}
    />
  )
}

// Advanced Table Types
export interface TableColumn<T = Record<string, unknown>> {
  key: string
  title: string
  dataIndex?: string
  sortable?: boolean
  filterable?: boolean
  width?: number | string
  render?: (value: unknown, record: T, index: number) => React.ReactNode
  sorter?: (a: T, b: T) => number
  filters?: Array<{ text: string; value: unknown }>
  fixed?: 'left' | 'right'
}

export interface TableData {
  [key: string]: unknown
  id?: string | number
}

export interface AdvancedTableProps<T = TableData> {
  columns: TableColumn<T>[]
  data: T[]
  loading?: boolean
  pagination?: {
    current: number
    pageSize: number
    total: number
    showSizeChanger?: boolean
    showQuickJumper?: boolean
    onChange?: (page: number, pageSize: number) => void
  }
  rowSelection?: {
    type?: 'checkbox' | 'radio'
    selectedRowKeys?: (string | number)[]
    onChange?: (selectedRowKeys: (string | number)[], selectedRows: T[]) => void
    getCheckboxProps?: (record: T) => Record<string, unknown>
  }
  scroll?: { x?: number | string; y?: number | string }
  onRow?: (record: T, index: number) => Record<string, unknown>
  className?: string
  searchable?: boolean
  exportable?: boolean
  refreshable?: boolean
  onRefresh?: () => void
  onExport?: () => void
  title?: React.ReactNode
  footer?: React.ReactNode
}

// Sortable Table Head Component
interface SortableTableHeadProps extends React.ComponentProps<"th"> {
  sortable?: boolean
  sortDirection?: 'asc' | 'desc' | null
  onSort?: () => void
}

function SortableTableHead({ 
  className, 
  sortable, 
  sortDirection, 
  onSort, 
  children,
  ...props 
}: SortableTableHeadProps) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "text-foreground h-10 px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",
        sortable && "cursor-pointer hover:bg-muted/50 select-none",
        className
      )}
      onClick={sortable ? onSort : undefined}
      {...props}
    >
      <div className="flex items-center gap-1">
        {children}
        {sortable && (
          <div className="flex flex-col">
            {sortDirection === null && <ChevronsUpDown className="h-3 w-3" />}
            {sortDirection === 'asc' && <ChevronUp className="h-3 w-3" />}
            {sortDirection === 'desc' && <ChevronDown className="h-3 w-3" />}
          </div>
        )}
      </div>
    </th>
  )
}

// Table Toolbar Component
interface TableToolbarProps {
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  filters?: React.ReactNode
  actions?: React.ReactNode
  exportable?: boolean
  refreshable?: boolean
  onExport?: () => void
  onRefresh?: () => void
  className?: string
}

function TableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters,
  actions,
  exportable,
  refreshable,
  onExport,
  onRefresh,
  className
}: TableToolbarProps) {
  return (
    <div className={cn("flex items-center justify-between gap-4 p-4", className)}>
      <div className="flex items-center gap-2 flex-1">
        {onSearchChange && (
          <div className="relative max-w-sm">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-8"
            />
          </div>
        )}
        {filters}
      </div>
      <div className="flex items-center gap-2">
        {actions}
        {refreshable && (
          <Button variant="outline" size="sm" onClick={onRefresh}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        )}
        {exportable && (
          <Button variant="outline" size="sm" onClick={onExport}>
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>
        )}
      </div>
    </div>
  )
}

// Pagination Component
interface TablePaginationProps {
  current: number
  pageSize: number
  total: number
  showSizeChanger?: boolean
  showQuickJumper?: boolean
  onChange?: (page: number, pageSize: number) => void
  className?: string
}

function TablePagination({
  current,
  pageSize,
  total,
  showSizeChanger,
  showQuickJumper,
  onChange,
  className
}: TablePaginationProps) {
  const totalPages = Math.ceil(total / pageSize)
  const startItem = (current - 1) * pageSize + 1
  const endItem = Math.min(current * pageSize, total)

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages && onChange) {
      onChange(page, pageSize)
    }
  }

  const handlePageSizeChange = (newPageSize: string) => {
    if (onChange) {
      onChange(1, parseInt(newPageSize))
    }
  }

  return (
    <div className={cn("flex items-center justify-between px-4 py-3 border-t", className)}>
      <div className="flex items-center gap-4">
        <span className="text-sm text-muted-foreground">
          Showing {startItem} to {endItem} of {total} results
        </span>
        {showSizeChanger && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Show</span>
            <Select value={pageSize.toString()} onValueChange={handlePageSizeChange}>
              <SelectTrigger className="h-8 w-16">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-sm text-muted-foreground">per page</span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => handlePageChange(current - 1)}
          disabled={current <= 1}
        >
          Previous
        </Button>
        <div className="flex items-center gap-1">
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const page = i + 1
            return (
              <Button
                key={page}
                variant={current === page ? "default" : "outline"}
                size="sm"
                onClick={() => handlePageChange(page)}
                className="w-8 h-8 p-0"
              >
                {page}
              </Button>
            )
          })}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handlePageChange(current + 1)}
          disabled={current >= totalPages}
        >
          Next
        </Button>
        {showQuickJumper && (
          <div className="flex items-center gap-2 ml-4">
            <span className="text-sm text-muted-foreground">Go to</span>
            <Input
              type="number"
              min={1}
              max={totalPages}
              className="h-8 w-16"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const page = parseInt((e.target as HTMLInputElement).value)
                  handlePageChange(page)
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  )
}

// Advanced Table Component
function AdvancedTable<T extends TableData>({
  columns,
  data,
  loading = false,
  pagination,
  rowSelection,
  scroll,
  onRow,
  className,
  searchable = false,
  exportable = false,
  refreshable = false,
  onRefresh,
  onExport,
  title,
  footer,
  ...props
}: AdvancedTableProps<T>) {
  const [searchValue, setSearchValue] = React.useState("")
  const [sortConfig, setSortConfig] = React.useState<{
    key: string
    direction: 'asc' | 'desc'
  } | null>(null)
  const [selectedRowKeys, setSelectedRowKeys] = React.useState<(string | number)[]>(
    rowSelection?.selectedRowKeys || []
  )

  // Filter data based on search
  const filteredData = React.useMemo(() => {
    if (!searchValue) return data
    
    return data.filter((item) =>
      Object.values(item).some((value) =>
        String(value).toLowerCase().includes(searchValue.toLowerCase())
      )
    )
  }, [data, searchValue])

  // Sort data
  const sortedData = React.useMemo(() => {
    if (!sortConfig) return filteredData

    const { key, direction } = sortConfig
    const column = columns.find(col => col.key === key)
    
    return [...filteredData].sort((a, b) => {
      if (column?.sorter) {
        return direction === 'asc' ? column.sorter(a, b) : column.sorter(b, a)
      }
      
      const aValue = column?.dataIndex ? a[column.dataIndex] : a[key]
      const bValue = column?.dataIndex ? b[column.dataIndex] : b[key]
      
      // Type-safe comparison
      const aVal = String(aValue || '')
      const bVal = String(bValue || '')
      
      if (aVal < bVal) return direction === 'asc' ? -1 : 1
      if (aVal > bVal) return direction === 'asc' ? 1 : -1
      return 0
    })
  }, [filteredData, sortConfig, columns])

  // Handle sorting
  const handleSort = (key: string) => {
    setSortConfig(current => {
      if (current?.key === key) {
        if (current.direction === 'asc') {
          return { key, direction: 'desc' }
        } else {
          return null // Remove sorting
        }
      }
      return { key, direction: 'asc' }
    })
  }

  // Handle row selection
  const handleRowSelect = (recordKey: string | number, selected: boolean) => {
    const newSelectedKeys = selected
      ? [...selectedRowKeys, recordKey]
      : selectedRowKeys.filter(key => key !== recordKey)
    
    setSelectedRowKeys(newSelectedKeys)
    
    if (rowSelection?.onChange) {
      const selectedRows = data.filter(item => {
        const key = item.id ?? (item as Record<string, unknown>).key;
        return typeof key === 'string' || typeof key === 'number'
          ? newSelectedKeys.includes(key)
          : false;
      })
      rowSelection.onChange(newSelectedKeys, selectedRows)
    }
  }

  // Handle select all
  const handleSelectAll = (selected: boolean) => {
    const newSelectedKeys = selected 
      ? data.map(item => {
          const key = item.id || (item as Record<string, unknown>).key
          return typeof key === 'string' || typeof key === 'number' ? key : String(key)
        }).filter(Boolean) as (string | number)[]
      : []
    setSelectedRowKeys(newSelectedKeys)
    
    if (rowSelection?.onChange) {
      const selectedRows = selected ? data : []
      rowSelection.onChange(newSelectedKeys, selectedRows)
    }
  }

  const isAllSelected = selectedRowKeys.length === data.length && data.length > 0
  const isIndeterminate = selectedRowKeys.length > 0 && selectedRowKeys.length < data.length

  return (
    <div className={cn("w-full space-y-0", className)}>
      {(searchable || exportable || refreshable || title) && (
        <div className="border rounded-t-lg">
          {title && (
            <div className="px-4 py-3 border-b">
              <h3 className="text-lg font-medium">{title}</h3>
            </div>
          )}
          <TableToolbar
            searchValue={searchValue}
            onSearchChange={searchable ? setSearchValue : undefined}
            exportable={exportable}
            refreshable={refreshable}
            onExport={onExport}
            onRefresh={onRefresh}
          />
        </div>
      )}
      
      <div className="border rounded-lg overflow-hidden">
        <div 
          className="relative w-full overflow-x-auto" 
          style={{ 
            maxWidth: scroll?.x, 
            maxHeight: scroll?.y,
            overflowX: scroll?.x ? 'auto' : undefined,
            overflowY: scroll?.y ? 'auto' : undefined
          }}
        >
          <table className="w-full caption-bottom text-sm" {...props}>
            <thead className="[&_tr]:border-b">
              <tr className="hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors">
                {rowSelection && (
                  <th className="h-10 px-2 text-left align-middle font-medium">
                    <Checkbox
                      checked={isAllSelected}
                      onCheckedChange={handleSelectAll}
                      aria-label={isIndeterminate ? "Partially selected" : "Select all"}
                    />
                  </th>
                )}
                {columns.map((column) => (
                  <SortableTableHead
                    key={column.key}
                    sortable={column.sortable}
                    sortDirection={
                      sortConfig?.key === column.key ? sortConfig.direction : null
                    }
                    onSort={() => column.sortable && handleSort(column.key)}
                    style={{ width: column.width }}
                  >
                    {column.title}
                  </SortableTableHead>
                ))}
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {loading ? (
                <tr>
                  <td colSpan={columns.length + (rowSelection ? 1 : 0)} className="h-24 text-center">
                    <div className="flex items-center justify-center">
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      Loading...
                    </div>
                  </td>
                </tr>
              ) : sortedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (rowSelection ? 1 : 0)} className="h-24 text-center text-muted-foreground">
                    No data found
                  </td>
                </tr>
              ) : (
                sortedData.map((record, index) => {
                  const recordKey = record.id || (record as Record<string, unknown>).key || index
                  const keyStr = typeof recordKey === 'string' || typeof recordKey === 'number' ? recordKey : String(recordKey)
                  const isSelected = selectedRowKeys.includes(keyStr)
                  
                  return (
                    <tr
                      key={keyStr}
                      className={cn(
                        "hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors",
                        isSelected && "bg-muted/50"
                      )}
                      {...(onRow ? onRow(record, index) : {})}
                    >
                      {rowSelection && (
                        <td className="p-2 align-middle">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) => 
                              handleRowSelect(keyStr, checked as boolean)
                            }
                            {...(rowSelection.getCheckboxProps ? rowSelection.getCheckboxProps(record) : {})}
                          />
                        </td>
                      )}
                      {columns.map((column) => {
                        const cellValue = column.dataIndex ? record[column.dataIndex] : record[column.key]
                        return (
                          <td
                            key={column.key}
                            className="p-2 align-middle whitespace-nowrap"
                          >
                            {column.render
                              ? (column.render(cellValue, record, index) as React.ReactNode)
                              : (cellValue as React.ReactNode)
                            }
                          </td>
                        )
                      })}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        
        {pagination && (
          <TablePagination
            current={pagination.current}
            pageSize={pagination.pageSize}
            total={pagination.total}
            showSizeChanger={pagination.showSizeChanger}
            showQuickJumper={pagination.showQuickJumper}
            onChange={pagination.onChange}
          />
        )}
      </div>
      
      {footer && (
        <div className="border-t p-4">
          {footer}
        </div>
      )}
    </div>
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  SortableTableHead,
  TableToolbar,
  TablePagination,
  AdvancedTable,
}
