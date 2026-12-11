"use client";

import * as React from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Document as DocxDocument,
  Packer,
  Paragraph,
  Table as DocxTable,
  TableRow as DocxTableRow,
  TableCell as DocxTableCell,
  WidthType,
  AlignmentType,
  TextRun,
  BorderStyle,
} from "docx";
import { saveAs } from "file-saver";
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
  ColumnSizingState,
  ColumnOrderState,
  GroupingState,
  getExpandedRowModel,
  getGroupedRowModel,
  PaginationState,
} from "@tanstack/react-table";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  Settings2,
  Printer,
  FileText,
  FileSpreadsheet,
  Download,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  GripVertical,
  X,
  ChevronRight as ChevronRightIcon,
  Folder,
  FolderOpen,
  Filter,
  FilterX,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  searchKey?: string;
  searchPlaceholder?: string;
  onRowClick?: (row: TData) => void;
  onRowDoubleClick?: (row: TData) => void;
  enableSearch?: boolean;
  enableColumnVisibility?: boolean;
  enablePagination?: boolean;
  // Advanced filtering
  enableAdvancedFiltering?: boolean;
  pageSize?: number;
  className?: string;
  // Row selection properties
  enableRowSelection?: boolean;
  selectionMode?: "single" | "multiple";
  onSelectionChange?: (selectedRows: TData[]) => void;
  selectedRows?: TData[];
  rowIdAccessor?: keyof TData | ((row: TData) => string);
  // Column width properties
  enableColumnResizing?: boolean;
  defaultColumnWidth?: number;
  minColumnWidth?: number;
  maxColumnWidth?: number;
  columnWidths?: Record<string, number>;
  // Column stretching
  stretchColumns?: boolean;
  // Column reordering
  enableColumnReordering?: boolean;
  // Column grouping - drag column headers to the grouping area to group data
  enableGrouping?: boolean;
  // Export options
  enableExport?: boolean;
  exportFileName?: string;
  // Table height and scrolling
  tableHeight?: string | number;
  maxHeight?: string | number;
  disablePaginationWithHeight?: boolean;
}

export function ReusableDataTable<TData, TValue>({
  columns,
  data,
  searchKey,
  searchPlaceholder = "Search...",
  onRowClick,
  onRowDoubleClick,
  enableSearch = true,
  enableColumnVisibility = true,
  enablePagination = true,
  // Advanced filtering
  enableAdvancedFiltering = true,
  pageSize = 10,
  className,
  // Row selection props
  enableRowSelection = false,
  selectionMode = "single",
  onSelectionChange,
  selectedRows = [],
  rowIdAccessor = "id" as keyof TData,
  // Column width props
  enableColumnResizing = true,
  defaultColumnWidth = 180,
  minColumnWidth = 50,
  maxColumnWidth = 500,
  columnWidths = {},
  // Column stretching
  stretchColumns = true,
  // Column reordering
  enableColumnReordering = true,
  // Column grouping
  enableGrouping = true,
  // Export options
  enableExport = true,
  exportFileName = "table-export",
  // Table height and scrolling
  tableHeight = "400px",
  maxHeight,
  disablePaginationWithHeight = false,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});
  const [globalFilter, setGlobalFilter] = React.useState("");
  const [columnSizing, setColumnSizing] =
    React.useState<ColumnSizingState>(columnWidths);
  const [columnOrder, setColumnOrder] = React.useState<ColumnOrderState>([]);
  const [draggedColumn, setDraggedColumn] = React.useState<string | null>(null);
  const [grouping, setGrouping] = React.useState<GroupingState>([]);
  const [dragOverGroupArea, setDragOverGroupArea] = React.useState(false);
  const [advancedFilters, setAdvancedFilters] = React.useState<
    Record<string, { type: string; value: string }>
  >({});
  const [tableReady, setTableReady] = React.useState(false);
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: pageSize,
  });

  // Mark table as ready after component mount
  React.useEffect(() => {
    // Defer initialization to next tick after component has mounted
    const timer = setTimeout(() => {
      setTableReady(true);
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // Update pagination when pageSize prop changes
  React.useEffect(() => {
    setPagination((prev) => ({
      ...prev,
      pageSize: pageSize,
    }));
  }, [pageSize]);

  // Add custom scrollbar styles
  React.useEffect(() => {
    const styleId = "custom-table-scrollbar-styles";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(203, 213, 225, 0.5);
          border-radius: 3px;
          transition: background 0.2s ease;
        }
        .custom-scrollbar:hover::-webkit-scrollbar-thumb {
          background: rgba(203, 213, 225, 0.8);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(148, 163, 184, 0.9);
        }
        .custom-scrollbar::-webkit-scrollbar-corner {
          background: transparent;
        }
        /* For Firefox */
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(203, 213, 225, 0.5) transparent;
          transition: scrollbar-color 0.2s ease;
        }
        .custom-scrollbar:hover {
          scrollbar-color: rgba(203, 213, 225, 0.8) transparent;
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  // Helper function to get row ID
  const getRowId = React.useCallback(
    (row: TData): string => {
      if (typeof rowIdAccessor === "function") {
        return rowIdAccessor(row);
      }
      return String(row[rowIdAccessor]);
    },
    [rowIdAccessor]
  );

  // Handle row selection change
  const handleRowSelection = React.useCallback(
    (row: TData) => {
      if (!enableRowSelection || !onSelectionChange) return;

      const rowId = getRowId(row);
      const isSelected = selectedRows.some(
        (selectedRow) => getRowId(selectedRow) === rowId
      );

      let newSelectedRows: TData[];

      if (selectionMode === "single") {
        newSelectedRows = isSelected ? [] : [row];
      } else {
        if (isSelected) {
          newSelectedRows = selectedRows.filter(
            (selectedRow) => getRowId(selectedRow) !== rowId
          );
        } else {
          newSelectedRows = [...selectedRows, row];
        }
      }

      onSelectionChange(newSelectedRows);
    },
    [
      enableRowSelection,
      onSelectionChange,
      selectedRows,
      selectionMode,
      getRowId,
    ]
  );

  // Custom filter function for advanced filtering
  const advancedFilterFn = React.useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (row: any, columnId: string, filterValue: any) => {
      if (!filterValue || typeof filterValue !== "object") return true;

      const { type, value } = filterValue;
      const cellValue = row.getValue(columnId);

      if (!value) return true;

      switch (type) {
        case "contains":
          return String(cellValue || "")
            .toLowerCase()
            .includes(value.toLowerCase());
        case "equals":
          return String(cellValue || "").toLowerCase() === value.toLowerCase();
        case "startsWith":
          return String(cellValue || "")
            .toLowerCase()
            .startsWith(value.toLowerCase());
        case "endsWith":
          return String(cellValue || "")
            .toLowerCase()
            .endsWith(value.toLowerCase());
        case "greaterThan":
          const numVal1 = Number(cellValue);
          const filterVal1 = Number(value);
          return !isNaN(numVal1) && !isNaN(filterVal1) && numVal1 > filterVal1;
        case "lessThan":
          const numVal2 = Number(cellValue);
          const filterVal2 = Number(value);
          return !isNaN(numVal2) && !isNaN(filterVal2) && numVal2 < filterVal2;
        case "greaterThanOrEqual":
          const numVal3 = Number(cellValue);
          const filterVal3 = Number(value);
          return !isNaN(numVal3) && !isNaN(filterVal3) && numVal3 >= filterVal3;
        case "lessThanOrEqual":
          const numVal4 = Number(cellValue);
          const filterVal4 = Number(value);
          return !isNaN(numVal4) && !isNaN(filterVal4) && numVal4 <= filterVal4;
        default:
          return String(cellValue || "")
            .toLowerCase()
            .includes(value.toLowerCase());
      }
    },
    []
  );

  // Create columns with selection column if enabled and add advanced filtering
  const enhancedColumns = React.useMemo(() => {
    // Add custom filter function to all columns for advanced filtering
    const columnsWithFilter = columns.map((column) => ({
      ...column,
      ...(enableAdvancedFiltering && { filterFn: "advancedFilter" as const }),
    })) as ColumnDef<TData, TValue>[];

    if (!enableRowSelection) return columnsWithFilter;

    const selectionColumn: ColumnDef<TData, TValue> = {
      id: "select",
      header: ({ table }) =>
        selectionMode === "multiple" ? (
          <input
            type="checkbox"
            checked={table.getIsAllPageRowsSelected()}
            onChange={(e) => {
              if (e.target.checked) {
                const allRows = table
                  .getRowModel()
                  .rows.map((row) => row.original);
                onSelectionChange?.(allRows);
              } else {
                onSelectionChange?.([]);
              }
            }}
            className="h-4 w-4 rounded border-gray-300"
          />
        ) : (
          "Select"
        ),
      cell: ({ row }) => {
        const rowData = row.original;
        const isSelected = selectedRows.some(
          (selectedRow) => getRowId(selectedRow) === getRowId(rowData)
        );
        return (
          <div className="flex items-center">
            <input
              type={selectionMode === "multiple" ? "checkbox" : "radio"}
              checked={isSelected}
              onChange={() => handleRowSelection(rowData)}
              className="h-4 w-4 rounded border-gray-300"
            />
          </div>
        );
      },
      enableSorting: false,
      enableHiding: false,
    };

    return selectionMode === "multiple"
      ? [selectionColumn, ...columnsWithFilter]
      : [...columnsWithFilter];
  }, [
    columns,
    enableRowSelection,
    selectionMode,
    selectedRows,
    getRowId,
    handleRowSelection,
    onSelectionChange,
    enableAdvancedFiltering,
  ]);

  // Calculate effective pagination setting
  const effectivePagination = React.useMemo(() => {
    if (disablePaginationWithHeight && tableHeight) {
      return false;
    }
    return enablePagination;
  }, [enablePagination, disablePaginationWithHeight, tableHeight]);

  // Always initialize the table, but use it only when component is mounted
  const table = useReactTable({
    data,
    columns: enhancedColumns,
    enableColumnResizing: enableColumnResizing,
    columnResizeMode: "onChange",
    defaultColumn: {
      size: defaultColumnWidth,
      minSize: minColumnWidth,
      maxSize: maxColumnWidth,
    },
    filterFns: {
      advancedFilter: advancedFilterFn,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnSizingChange: setColumnSizing,
    onColumnOrderChange: setColumnOrder,
    onGroupingChange: setGrouping,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: effectivePagination
      ? getPaginationRowModel()
      : undefined,
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getGroupedRowModel: enableGrouping ? getGroupedRowModel() : undefined,
    getExpandedRowModel: enableGrouping ? getExpandedRowModel() : undefined,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      columnSizing,
      columnOrder,
      grouping,
      rowSelection,
      globalFilter,
      ...(effectivePagination && { pagination }),
    },
    initialState: {
      columnSizing: columnWidths,
      ...(effectivePagination && { pagination }),
    },
  });

  // Calculate if columns should stretch to fill table
  const shouldStretchColumns = React.useMemo(() => {
    if (!stretchColumns) return false;

    const totalDefinedWidth = enhancedColumns.reduce((total, column) => {
      const columnDef = column as ColumnDef<TData, TValue> & { size?: number };
      return total + (columnDef.size || defaultColumnWidth);
    }, 0);

    // If total width is less than a reasonable table width, stretch columns
    // Allow stretching even with column resizing if total width is small
    return totalDefinedWidth < 1000; // 1000px threshold for better responsive behavior
  }, [stretchColumns, enhancedColumns, defaultColumnWidth]);

  // Enhanced search functionality
  const handleSearch = React.useCallback(
    (value: string) => {
      if (searchKey) {
        table.getColumn(searchKey)?.setFilterValue(value);
      } else {
        setGlobalFilter(value);
      }
    },
    [searchKey, table]
  );

  // Column drag handlers
  const handleDragStart = React.useCallback(
    (e: React.DragEvent, columnId: string) => {
      if (!enableColumnReordering && !enableGrouping) return;
      setDraggedColumn(columnId);
      e.dataTransfer.effectAllowed = enableGrouping ? "copyMove" : "move";
      e.dataTransfer.setData("text/plain", columnId);
    },
    [enableColumnReordering, enableGrouping]
  );

  const handleDragOver = React.useCallback(
    (e: React.DragEvent) => {
      if (!enableColumnReordering || !draggedColumn) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
    },
    [enableColumnReordering, draggedColumn]
  );

  const handleDrop = React.useCallback(
    (e: React.DragEvent, targetColumnId: string) => {
      if (
        !enableColumnReordering ||
        !draggedColumn ||
        draggedColumn === targetColumnId
      )
        return;

      e.preventDefault();

      const currentColumns = table.getAllLeafColumns().map((col) => col.id);
      const draggedIndex = currentColumns.indexOf(draggedColumn);
      const targetIndex = currentColumns.indexOf(targetColumnId);

      if (draggedIndex === -1 || targetIndex === -1) return;

      // Create new column order
      const newColumnOrder = [...currentColumns];
      newColumnOrder.splice(draggedIndex, 1);
      newColumnOrder.splice(targetIndex, 0, draggedColumn);

      setColumnOrder(newColumnOrder);
      setDraggedColumn(null);
    },
    [enableColumnReordering, draggedColumn, table]
  );

  const handleDragEnd = React.useCallback(() => {
    setDraggedColumn(null);
    setDragOverGroupArea(false);
  }, []);

  // Grouping drag handlers
  const handleGroupAreaDragOver = React.useCallback(
    (e: React.DragEvent) => {
      if (!enableGrouping || !draggedColumn) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      setDragOverGroupArea(true);
    },
    [enableGrouping, draggedColumn]
  );

  const handleGroupAreaDragLeave = React.useCallback(
    (e: React.DragEvent) => {
      if (!enableGrouping) return;
      // Only set to false if we're leaving the group area completely
      if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) {
        setDragOverGroupArea(false);
      }
    },
    [enableGrouping]
  );

  const handleGroupAreaDrop = React.useCallback(
    (e: React.DragEvent) => {
      if (!enableGrouping || !draggedColumn) return;

      e.preventDefault();
      e.stopPropagation();

      // Add column to grouping if not already grouped
      if (!grouping.includes(draggedColumn)) {
        setGrouping((prev) => [...prev, draggedColumn]);
      }

      setDraggedColumn(null);
      setDragOverGroupArea(false);
    },
    [enableGrouping, draggedColumn, grouping]
  );

  const removeGrouping = React.useCallback((columnId: string) => {
    setGrouping((prev) => prev.filter((id) => id !== columnId));
  }, []);

  const clearAllGrouping = React.useCallback(() => {
    setGrouping([]);
  }, []);

  // Advanced filtering functions
  const handleAdvancedFilter = React.useCallback(
    (columnId: string, filterType: string, value: string) => {
      // Store the filter configuration (even if value is empty, to preserve filter type)
      setAdvancedFilters((prev) => ({
        ...prev,
        [columnId]: { type: filterType, value },
      }));

      // Apply the filter - set the filter value with type and value
      const column = table.getColumn(columnId);
      if (!column) return;

      if (!value) {
        // If value is empty, clear the filter but keep the filter type stored
        column.setFilterValue(undefined);
        return;
      }

      // Set the filter value as an object containing both type and value
      // The actual filtering will be handled by a custom filter function
      column.setFilterValue({ type: filterType, value });
    },
    [table]
  );

  const clearColumnFilter = React.useCallback(
    (columnId: string) => {
      // Remove filter from state
      setAdvancedFilters((prev) => {
        const newFilters = { ...prev };
        delete newFilters[columnId];
        return newFilters;
      });
      // Clear the table column filter
      table.getColumn(columnId)?.setFilterValue(undefined);
    },
    [table]
  );

  const getFilterOptions = React.useCallback(
    (columnId: string) => {
      // Determine appropriate filter options based on column data type
      const column = table.getColumn(columnId);
      if (!column) return [];

      const baseOptions = [
        { value: "contains", label: "Contains" },
        { value: "equals", label: "Equals" },
        { value: "startsWith", label: "Starts with" },
        { value: "endsWith", label: "Ends with" },
        { value: "greaterThan", label: "Greater than" },
        { value: "lessThan", label: "Less than" },
        { value: "greaterThanOrEqual", label: "Greater than or equal" },
        { value: "lessThanOrEqual", label: "Less than or equal" },
      ];

      // Return all options for all columns (numeric and text)
      return baseOptions;
    },
    [table]
  );

  // Excel export function
  const exportToExcel = React.useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (rows: any[], columns: any[], filename: string) => {
      try {
        // Create CSV content based on visible table structure
        const headers = columns.map((col) =>
          typeof col.columnDef.header === "string"
            ? col.columnDef.header
            : col.id
        );

        const csvContent = [
          headers.join(","),
          ...rows.map((row) => {
            // Handle grouped rows
            if (row.getIsGrouped()) {
              const groupValue = String(
                row.getGroupingValue(row.groupingColumnId!)
              );
              const itemCount = row.subRows.length;
              // Create a group header row
              return [
                `"${groupValue} (${itemCount} ${
                  itemCount === 1 ? "item" : "items"
                })"`,
                ...Array(headers.length - 1).fill('""'),
              ].join(",");
            }

            // Handle regular data rows
            return columns
              .map((col) => {
                const cell = row
                  .getVisibleCells()
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  .find((cell: any) => cell.column.id === col.id);
                if (!cell || cell.getIsGrouped() || cell.getIsPlaceholder())
                  return '""';
                const cellValue = String(cell.getValue() || "");
                return `"${cellValue.replace(/"/g, '""')}"`;
              })
              .join(",");
          }),
        ].join("\n");

        // Download CSV file
        const blob = new Blob([csvContent], {
          type: "text/csv;charset=utf-8;",
        });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}.csv`;
        link.click();
        URL.revokeObjectURL(link.href);
      } catch (error) {
        console.error("Export to Excel failed:", error);
      }
    },
    []
  );

  // PDF export function with actual PDF generation
  const exportToPDF = React.useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (rows: any[], columns: any[], filename: string) => {
      try {
        // Create new PDF document
        const doc = new jsPDF();

        // Add title
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text(filename.toUpperCase(), 14, 20);

        // Prepare table data
        const headers = columns.map((col) =>
          typeof col.columnDef.header === "string"
            ? col.columnDef.header
            : col.id
        );

        // Use any for compatibility with autoTable types
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tableData: any[][] = [];

        rows.forEach((row) => {
          // Handle grouped rows
          if (row.getIsGrouped()) {
            const groupValue = String(
              row.getGroupingValue(row.groupingColumnId!)
            );
            const itemCount = row.subRows.length;
            tableData.push([
              {
                content: `${groupValue} (${itemCount} ${
                  itemCount === 1 ? "item" : "items"
                })`,
                colSpan: headers.length,
                styles: {
                  fillColor: [230, 230, 230],
                  fontStyle: "bold" as const,
                  textColor: [0, 0, 0],
                },
              },
            ]);
            return;
          }

          // Handle regular data rows
          const rowData = columns.map((col) => {
            const cell = row
              .getVisibleCells()
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .find((cell: any) => cell.column.id === col.id);
            if (!cell || cell.getIsGrouped() || cell.getIsPlaceholder())
              return "";
            return String(cell.getValue() || "");
          });

          // Add indentation for grouped items
          if (row.depth > 0) {
            rowData[0] = "  ".repeat(row.depth) + rowData[0];
          }

          tableData.push(rowData);
        });

        // Generate table using autoTable
        autoTable(doc, {
          head: [headers],
          body: tableData,
          startY: 30,
          styles: {
            fontSize: 8,
            cellPadding: 3,
          },
          headStyles: {
            fillColor: [41, 128, 185], // Blue header
            textColor: 255,
            fontStyle: "bold",
          },
          alternateRowStyles: {
            fillColor: [245, 245, 245], // Light gray for alternate rows
          },
          tableLineColor: [0, 0, 0],
          tableLineWidth: 0.1,
          margin: { top: 30, left: 14, right: 14 },
        });

        // Add footer with timestamp
        const pageCount = doc.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
          doc.setPage(i);
          doc.setFontSize(8);
          doc.setFont("helvetica", "normal");
          doc.text(
            `Generated on ${new Date().toLocaleString()} - Page ${i} of ${pageCount}`,
            14,
            doc.internal.pageSize.height - 10
          );
        }

        // Save the PDF
        doc.save(`${filename}.pdf`);
      } catch (error) {
        console.error("Export to PDF failed:", error);
        // Fallback to text export if PDF generation fails
        const headers = columns.map((col) =>
          typeof col.columnDef.header === "string"
            ? col.columnDef.header
            : col.id
        );

        let content = `${filename.toUpperCase()}\n\n`;
        content += headers.join(" | ") + "\n";
        content += "-".repeat(headers.join(" | ").length) + "\n";

        rows.forEach((row) => {
          if (row.getIsGrouped()) {
            const groupValue = String(
              row.getGroupingValue(row.groupingColumnId!)
            );
            const itemCount = row.subRows.length;
            content += `\n${groupValue} (${itemCount} ${
              itemCount === 1 ? "item" : "items"
            })\n`;
            content += "-".repeat(groupValue.length + 20) + "\n";
            return;
          }

          const indent = row.depth > 0 ? "  ".repeat(row.depth) : "";
          const rowData = columns.map((col) => {
            const cell = row
              .getVisibleCells()
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .find((cell: any) => cell.column.id === col.id);
            if (!cell || cell.getIsGrouped() || cell.getIsPlaceholder())
              return "";
            return String(cell.getValue() || "");
          });
          content += indent + rowData.join(" | ") + "\n";
        });

        const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}_fallback.txt`;
        link.click();
        URL.revokeObjectURL(link.href);
      }
    },
    []
  );

  // DOCX export function with actual Word document generation
  const exportToDocx = React.useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (rows: any[], columns: any[], filename: string) => {
      try {
        const headers = columns.map((col) =>
          typeof col.columnDef.header === "string"
            ? col.columnDef.header
            : col.id
        );

        // Add title
        const titleParagraph = new Paragraph({
          children: [
            new TextRun({
              text: filename.toUpperCase(),
              bold: true,
              size: 32, // 16pt font
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 }, // Space after title
        });

        // Create table rows for Word document
        const tableRows: DocxTableRow[] = [];

        // Add header row
        const headerRow = new DocxTableRow({
          children: headers.map(
            (header) =>
              new DocxTableCell({
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: String(header),
                        bold: true,
                        color: "FFFFFF",
                      }),
                    ],
                    alignment: AlignmentType.CENTER,
                  }),
                ],
                shading: {
                  fill: "2980B9", // Blue background
                },
                width: {
                  size: Math.floor(100 / headers.length),
                  type: WidthType.PERCENTAGE,
                },
              })
          ),
          tableHeader: true,
        });
        tableRows.push(headerRow);

        // Add data rows
        rows.forEach((row) => {
          // Handle grouped rows
          if (row.getIsGrouped()) {
            const groupValue = String(
              row.getGroupingValue(row.groupingColumnId!)
            );
            const itemCount = row.subRows.length;
            const groupRow = new DocxTableRow({
              children: [
                new DocxTableCell({
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: `${groupValue} (${itemCount} ${
                            itemCount === 1 ? "item" : "items"
                          })`,
                          bold: true,
                        }),
                      ],
                    }),
                  ],
                  columnSpan: headers.length,
                  shading: {
                    fill: "E6E6E6", // Light gray background for groups
                  },
                }),
              ],
            });
            tableRows.push(groupRow);
            return;
          }

          // Handle regular data rows
          const rowData = columns.map((col) => {
            const cell = row
              .getVisibleCells()
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .find((cell: any) => cell.column.id === col.id);
            if (!cell || cell.getIsGrouped() || cell.getIsPlaceholder())
              return "";
            return String(cell.getValue() || "");
          });

          // Add indentation for grouped items
          let firstCellText = rowData[0];
          if (row.depth > 0) {
            firstCellText = "  ".repeat(row.depth) + firstCellText;
          }

          const dataRow = new DocxTableRow({
            children: rowData.map(
              (cellData, index) =>
                new DocxTableCell({
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: index === 0 ? firstCellText : String(cellData),
                        }),
                      ],
                    }),
                  ],
                  width: {
                    size: Math.floor(100 / headers.length),
                    type: WidthType.PERCENTAGE,
                  },
                })
            ),
          });
          tableRows.push(dataRow);
        });

        // Create the table
        const table = new DocxTable({
          rows: tableRows,
          width: {
            size: 100,
            type: WidthType.PERCENTAGE,
          },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 1 },
            bottom: { style: BorderStyle.SINGLE, size: 1 },
            left: { style: BorderStyle.SINGLE, size: 1 },
            right: { style: BorderStyle.SINGLE, size: 1 },
            insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
            insideVertical: { style: BorderStyle.SINGLE, size: 1 },
          },
        });

        // Add footer paragraph
        const footerParagraph = new Paragraph({
          children: [
            new TextRun({
              text: `Generated on ${new Date().toLocaleString()}`,
              italics: true,
              size: 16, // 8pt font
            }),
          ],
          alignment: AlignmentType.RIGHT,
          spacing: { before: 400 }, // Space before footer
        });

        // Create document
        const doc = new DocxDocument({
          sections: [
            {
              children: [titleParagraph, table, footerParagraph],
            },
          ],
        });

        // Generate buffer and save
        const buffer = await Packer.toBuffer(doc);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const blob = new Blob([buffer as any], {
          type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        });
        saveAs(blob, `${filename}.docx`);
      } catch (error) {
        console.error("Export to DOCX failed:", error);
        // Fallback to text export if Word generation fails
        const headers = columns.map((col) =>
          typeof col.columnDef.header === "string"
            ? col.columnDef.header
            : col.id
        );

        let content = `${filename.toUpperCase()}\n\n`;
        content += headers.join("\t") + "\n";

        rows.forEach((row) => {
          // Handle grouped rows
          if (row.getIsGrouped()) {
            const groupValue = String(
              row.getGroupingValue(row.groupingColumnId!)
            );
            const itemCount = row.subRows.length;
            content += `\n${groupValue} (${itemCount} ${
              itemCount === 1 ? "item" : "items"
            })\n`;
            return;
          }

          // Handle regular data rows with proper indentation for grouped items
          const indent = row.depth > 0 ? "\t".repeat(row.depth) : "";
          const rowData = columns.map((col) => {
            const cell = row
              .getVisibleCells()
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .find((cell: any) => cell.column.id === col.id);
            if (!cell || cell.getIsGrouped() || cell.getIsPlaceholder())
              return "";
            return String(cell.getValue() || "");
          });
          content += indent + rowData.join("\t") + "\n";
        });

        // Download as tab-separated text file (basic DOCX alternative)
        const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}-document.txt`;
        link.click();
        URL.revokeObjectURL(link.href);
      }
    },
    []
  );

  // Export functionality
  const handleExport = React.useCallback(
    async (type: "excel" | "pdf" | "docx") => {
      // Use the current row model which includes grouping, sorting, filtering, and pagination state
      const visibleRows = table.getRowModel().rows;
      const visibleColumns = table
        .getVisibleLeafColumns()
        .filter((col) => col.id !== "select"); // Exclude selection column

      switch (type) {
        case "excel":
          exportToExcel(visibleRows, visibleColumns, exportFileName);
          break;
        case "pdf":
          exportToPDF(visibleRows, visibleColumns, exportFileName);
          break;
        case "docx":
          await exportToDocx(visibleRows, visibleColumns, exportFileName);
          break;
      }
    },
    [table, exportFileName, exportToExcel, exportToPDF, exportToDocx]
  );

  return (
    <div className={`space-y-0 ${className}`}>
      {/* Active Filters Summary */}
      {enableAdvancedFiltering && Object.keys(advancedFilters).length > 0 && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-md mb-2">
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-sm font-medium text-blue-700">
              Active Filters:
            </span>
            {Object.entries(advancedFilters).map(([columnId, filter]) => {
              const column = table.getColumn(columnId);
              const columnName =
                typeof column?.columnDef.header === "string"
                  ? column.columnDef.header
                  : columnId;

              return (
                <div
                  key={columnId}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-blue-200 text-blue-800 rounded-md text-sm"
                >
                  <span className="font-medium">{columnName}:</span>
                  <span>
                    {filter.type} &quot;{filter.value}&quot;
                  </span>
                  <button
                    onClick={() => clearColumnFilter(columnId)}
                    className="ml-1 hover:bg-blue-300 rounded-full p-0.5"
                    title="Remove filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
            <button
              onClick={() => {
                setAdvancedFilters({});
                // Clear all column filters
                table.getAllColumns().forEach((column) => {
                  if (column.getCanFilter()) {
                    column.setFilterValue(undefined);
                  }
                });
              }}
              className="ml-2 text-xs text-blue-700 hover:text-blue-900 underline"
              title="Clear all filters"
            >
              Clear all
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="border border-white/20 rounded-lg overflow-hidden bg-white/5 backdrop-blur-sm">
        {/* Integrated Header with Search and Controls */}
        {(enableSearch ||
          enableColumnVisibility ||
          enableExport ||
          enableGrouping) && (
          <div className="flex items-center justify-between p-4 bg-emerald-600/85 backdrop-blur-md border-b border-white/20 rounded-t-lg">
            <div className="flex items-center space-x-4">
              {enableSearch && (
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2 top-2 h-3 w-3 text-gray-400" />
                  <Input
                    placeholder={searchPlaceholder}
                    value={
                      searchKey
                        ? (table
                            .getColumn(searchKey)
                            ?.getFilterValue() as string) ?? ""
                        : globalFilter
                    }
                    onChange={(event) => handleSearch(event.target.value)}
                    className="pl-7 h-8 text-sm bg-white/10 border-white/20 text-white placeholder:text-gray-300 focus:bg-white/20 focus:border-white/40"
                  />
                </div>
              )}

              {/* Grouping Area */}
              {enableGrouping && (
                <div
                  className={`min-h-8 px-3 py-1 border border-dashed border-white/30 rounded-md transition-all duration-200 flex-1 min-w-64 max-w-96 ${
                    dragOverGroupArea
                      ? "border-white/70 bg-white/20 border-solid"
                      : grouping.length > 0
                      ? "bg-white/10 border-white/40"
                      : "bg-white/5"
                  }`}
                  onDragOver={handleGroupAreaDragOver}
                  onDragLeave={handleGroupAreaDragLeave}
                  onDrop={handleGroupAreaDrop}
                >
                  {grouping.length > 0 ? (
                    <div className="flex items-center flex-wrap gap-1">
                      <span className="text-xs font-medium text-white/80 mr-1">
                        Grouped:
                      </span>
                      {grouping.map((columnId) => {
                        const column = table.getColumn(columnId);
                        const columnDef = column?.columnDef;
                        const headerValue =
                          typeof columnDef?.header === "string"
                            ? columnDef.header
                            : columnId;

                        return (
                          <div
                            key={columnId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/20 text-white rounded text-xs border border-white/20"
                          >
                            <Folder className="h-3 w-3" />
                            <span>{headerValue}</span>
                            <button
                              onClick={() => removeGrouping(columnId)}
                              className="ml-1 hover:bg-white/20 rounded-full p-0.5"
                              title="Remove grouping"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                      <button
                        onClick={clearAllGrouping}
                        className="ml-1 text-xs text-white/70 hover:text-white underline"
                        title="Clear all grouping"
                      >
                        Clear
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center text-white/60 text-xs">
                      <FolderOpen className="h-3 w-3 mr-1" />
                      Drop columns to group
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              {enableExport && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-sm bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
                    >
                      <Printer className="mr-1 h-3 w-3" />
                      Export
                      <ChevronDown className="ml-1 h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-40 bg-white/95 backdrop-blur-md border-white/20"
                  >
                    <DropdownMenuCheckboxItem
                      className="cursor-pointer hover:bg-emerald-50"
                      onClick={() => handleExport("excel")}
                    >
                      <FileSpreadsheet className="mr-2 h-3 w-3" />
                      Excel
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      className="cursor-pointer hover:bg-emerald-50"
                      onClick={() => handleExport("pdf")}
                    >
                      <FileText className="mr-2 h-3 w-3" />
                      PDF
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      className="cursor-pointer hover:bg-emerald-50"
                      onClick={async () => await handleExport("docx")}
                    >
                      <Download className="mr-2 h-3 w-3" />
                      Word
                    </DropdownMenuCheckboxItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {enableColumnVisibility && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-sm bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
                    >
                      <Settings2 className="mr-1 h-3 w-3" />
                      View
                      <ChevronDown className="ml-1 h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-48 bg-white/95 backdrop-blur-md border-white/20"
                  >
                    {table
                      .getAllColumns()
                      .filter(
                        (column) =>
                          typeof column.accessorFn !== "undefined" &&
                          column.getCanHide()
                      )
                      .map((column) => {
                        return (
                          <DropdownMenuCheckboxItem
                            key={column.id}
                            className="capitalize"
                            checked={column.getIsVisible()}
                            onCheckedChange={(value) =>
                              column.toggleVisibility(!!value)
                            }
                          >
                            {column.id}
                          </DropdownMenuCheckboxItem>
                        );
                      })}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        )}

        {/* Scrollable Table Container */}
        <div
          className="relative overflow-hidden"
          style={{
            height:
              typeof tableHeight === "number"
                ? `${tableHeight}px`
                : tableHeight,
            maxHeight: maxHeight
              ? typeof maxHeight === "number"
                ? `${maxHeight}px`
                : maxHeight
              : undefined,
          }}
        >
          <div
            className="overflow-auto h-full custom-scrollbar"
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(203, 213, 225, 0.5) transparent",
            }}
          >
            <Table
              style={{
                width: shouldStretchColumns
                  ? "100%"
                  : enableColumnResizing
                  ? table.getCenterTotalSize()
                  : "100%",
                tableLayout: shouldStretchColumns ? "auto" : "fixed", // Auto layout for stretching, fixed for precise control
                minWidth: shouldStretchColumns ? "max-content" : undefined, // Ensure table scales properly
              }}
              className="border-separate border-spacing-0 bg-white/10 backdrop-blur-sm shadow-sm"
            >
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup, groupIndex) => (
                  <TableRow
                    key={headerGroup.id}
                    className="border-b border-white/20"
                  >
                    {headerGroup.headers.map((header, index) => {
                      const isFirstRow = groupIndex === 0;
                      const isFirstCell = index === 0;
                      const isLastCell =
                        index === headerGroup.headers.length - 1;
                      const hasToolbar =
                        enableSearch || enableColumnVisibility || enableExport;

                      return (
                        <TableHead
                          key={header.id}
                          style={{
                            width: shouldStretchColumns
                              ? undefined
                              : enableColumnResizing
                              ? header.getSize()
                              : header.getSize(),
                            minWidth: shouldStretchColumns
                              ? `${header.getSize()}px`
                              : undefined,
                            position: "relative",
                            backgroundColor: "rgba(5, 150, 105, 0.85)", // Emerald with transparency
                            color: "white",
                            backdropFilter: "blur(12px)",
                          }}
                          className={`border-r border-white/20 text-sm font-semibold ${
                            index === headerGroup.headers.length - 1
                              ? "border-r-0"
                              : ""
                          } ${
                            enableColumnReordering
                              ? "transition-all duration-200"
                              : ""
                          } ${
                            draggedColumn === header.id ? "opacity-50" : ""
                          } ${
                            !hasToolbar && isFirstRow
                              ? isFirstCell
                                ? "rounded-tl-lg"
                                : isLastCell
                                ? "rounded-tr-lg"
                                : ""
                              : ""
                          }`}
                          draggable={enableColumnReordering || enableGrouping}
                          onDragStart={(e) => handleDragStart(e, header.id)}
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, header.id)}
                          onDragEnd={handleDragEnd}
                        >
                          <div
                            className={`flex items-center justify-between py-3 px-4 ${
                              header.column.getCanSort()
                                ? "cursor-pointer select-none hover:bg-white/20 hover:backdrop-blur-md rounded-md mx-1 -my-1 transition-all duration-200"
                                : ""
                            } ${
                              enableColumnReordering || enableGrouping
                                ? "cursor-move"
                                : ""
                            }`}
                            onClick={
                              header.column.getCanSort()
                                ? header.column.getToggleSortingHandler()
                                : undefined
                            }
                            title={
                              enableGrouping && enableColumnReordering
                                ? "Drag to reorder columns or drop above to group by this column"
                                : enableGrouping
                                ? "Drag to group by this column"
                                : enableColumnReordering
                                ? "Drag to reorder columns"
                                : undefined
                            }
                          >
                            <div className="flex items-center">
                              {(enableColumnReordering || enableGrouping) && (
                                <GripVertical className="h-3 w-3 mr-1 opacity-60 hover:opacity-100" />
                              )}
                              {header.isPlaceholder
                                ? null
                                : flexRender(
                                    header.column.columnDef.header,
                                    header.getContext()
                                  )}
                            </div>
                            <div className="flex items-center space-x-1">
                              {header.column.getCanSort() && (
                                <div>
                                  {{
                                    asc: <ArrowUp className="h-3 w-3" />,
                                    desc: <ArrowDown className="h-3 w-3" />,
                                  }[header.column.getIsSorted() as string] ?? (
                                    <ArrowUpDown className="h-3 w-3 opacity-50" />
                                  )}
                                </div>
                              )}
                              {enableAdvancedFiltering &&
                                !header.isPlaceholder &&
                                header.id !== "select" && (
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className={`h-6 w-6 p-0 hover:bg-cyan-600 hover:bg-opacity-50 ${
                                          advancedFilters[header.id]
                                            ? "text-yellow-300"
                                            : "text-white"
                                        }`}
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <Filter className="h-3 w-3" />
                                      </Button>
                                    </PopoverTrigger>
                                    <PopoverContent
                                      className="w-80"
                                      align="start"
                                    >
                                      <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                          <h4 className="font-medium text-sm">
                                            Filter:{" "}
                                            {typeof header.column.columnDef
                                              .header === "string"
                                              ? header.column.columnDef.header
                                              : header.id}
                                          </h4>
                                          {advancedFilters[header.id] && (
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              className="h-6 w-6 p-0"
                                              onClick={() =>
                                                clearColumnFilter(header.id)
                                              }
                                            >
                                              <FilterX className="h-3 w-3" />
                                            </Button>
                                          )}
                                        </div>

                                        <div className="space-y-2">
                                          <Label
                                            htmlFor={`filter-type-${header.id}`}
                                            className="text-xs"
                                          >
                                            Filter Type
                                          </Label>
                                          <Select
                                            value={
                                              advancedFilters[header.id]
                                                ?.type || "contains"
                                            }
                                            onValueChange={(value) => {
                                              const currentValue =
                                                advancedFilters[header.id]
                                                  ?.value || "";
                                              handleAdvancedFilter(
                                                header.id,
                                                value,
                                                currentValue
                                              );
                                            }}
                                          >
                                            <SelectTrigger className="h-8">
                                              <SelectValue placeholder="Select filter type" />
                                            </SelectTrigger>
                                            <SelectContent>
                                              {getFilterOptions(header.id).map(
                                                (option) => (
                                                  <SelectItem
                                                    key={option.value}
                                                    value={option.value}
                                                  >
                                                    {option.label}
                                                  </SelectItem>
                                                )
                                              )}
                                            </SelectContent>
                                          </Select>
                                        </div>

                                        <div className="space-y-2">
                                          <Label
                                            htmlFor={`filter-value-${header.id}`}
                                            className="text-xs"
                                          >
                                            Filter Value
                                          </Label>
                                          <Input
                                            id={`filter-value-${header.id}`}
                                            placeholder="Enter filter value..."
                                            value={
                                              advancedFilters[header.id]
                                                ?.value || ""
                                            }
                                            onChange={(e) => {
                                              const filterType =
                                                advancedFilters[header.id]
                                                  ?.type || "contains";
                                              handleAdvancedFilter(
                                                header.id,
                                                filterType,
                                                e.target.value
                                              );
                                            }}
                                            className="h-8"
                                          />
                                        </div>
                                      </div>
                                    </PopoverContent>
                                  </Popover>
                                )}
                            </div>
                          </div>
                          {enableColumnResizing &&
                            header.column.getCanResize() && (
                              <div
                                onMouseDown={header.getResizeHandler()}
                                onTouchStart={header.getResizeHandler()}
                                className={`absolute right-0 top-0 h-full w-1 cursor-col-resize bg-transparent hover:bg-blue-500 z-10 ${
                                  header.column.getIsResizing()
                                    ? "bg-blue-500"
                                    : ""
                                }`}
                                style={{
                                  transform: header.column.getIsResizing()
                                    ? `translateX(${
                                        table.getState().columnSizingInfo
                                          .deltaOffset
                                      }px)`
                                    : "",
                                }}
                              />
                            )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {!tableReady ? (
                  <TableRow>
                    <TableCell
                      colSpan={enhancedColumns.length}
                      className="h-32"
                    >
                      <div className="flex justify-center items-center h-full">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => {
                    const rowData = row.original;
                    const isSelected =
                      enableRowSelection &&
                      selectedRows.some(
                        (selectedRow) =>
                          getRowId(selectedRow) === getRowId(rowData)
                      );

                    // Handle grouped rows
                    if (row.getIsGrouped()) {
                      return (
                        <TableRow
                          key={row.id}
                          className="bg-gray-100 font-medium"
                        >
                          <TableCell
                            colSpan={enhancedColumns.length}
                            className="border-r-0"
                          >
                            <div className="flex items-center gap-2 py-1">
                              <button
                                onClick={row.getToggleExpandedHandler()}
                                className="flex items-center gap-1 hover:bg-gray-200 rounded px-2 py-1"
                              >
                                {row.getIsExpanded() ? (
                                  <ChevronRightIcon className="h-4 w-4 rotate-90 transition-transform" />
                                ) : (
                                  <ChevronRightIcon className="h-4 w-4 transition-transform" />
                                )}
                                {row.getIsExpanded() ? (
                                  <FolderOpen className="h-4 w-4" />
                                ) : (
                                  <Folder className="h-4 w-4" />
                                )}
                              </button>
                              <span className="font-semibold">
                                {String(
                                  row.getGroupingValue(row.groupingColumnId!)
                                )}
                              </span>
                              <span className="text-sm text-gray-600 ml-auto">
                                ({row.subRows.length}{" "}
                                {row.subRows.length === 1 ? "item" : "items"})
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    }

                    return (
                      <TableRow
                        key={row.id}
                        data-state={
                          (row.getIsSelected() || isSelected) && "selected"
                        }
                        className={`border-b border-white/10 transition-all duration-200 ${
                          onRowClick || onRowDoubleClick || enableRowSelection
                            ? "cursor-pointer hover:bg-white/20 hover:backdrop-blur-md"
                            : ""
                        } ${
                          isSelected
                            ? "bg-white/30 backdrop-blur-sm shadow-sm"
                            : "hover:bg-white/10"
                        } ${row.depth > 0 ? "bg-white/5" : ""}`}
                        style={{
                          paddingLeft:
                            row.depth > 0 ? `${row.depth * 20}px` : undefined,
                        }}
                        onClick={(e) => {
                          // Don't trigger row selection if clicking on checkbox/radio input
                          if ((e.target as HTMLElement).tagName === "INPUT")
                            return;

                          if (enableRowSelection && !onRowClick) {
                            handleRowSelection(rowData);
                          } else {
                            onRowClick?.(rowData);
                          }
                        }}
                        onDoubleClick={() => onRowDoubleClick?.(rowData)}
                      >
                        {row.getVisibleCells().map((cell, index) => {
                          // Skip rendering cells for grouped columns in data rows
                          if (cell.getIsGrouped()) {
                            return null;
                          }

                          return (
                            <TableCell
                              key={cell.id}
                              style={{
                                width: shouldStretchColumns
                                  ? undefined
                                  : enableColumnResizing
                                  ? cell.column.getSize()
                                  : cell.column.getSize(),
                                minWidth: shouldStretchColumns
                                  ? `${cell.column.getSize()}px`
                                  : undefined,
                                paddingLeft:
                                  index === 0 && row.depth > 0
                                    ? `${20 + row.depth * 20}px`
                                    : undefined,
                              }}
                              className={`border-r border-white/10 py-3 px-4 text-sm text-gray-800 ${
                                index === row.getVisibleCells().length - 1
                                  ? "border-r-0"
                                  : ""
                              }`}
                            >
                              {cell.getIsPlaceholder()
                                ? null
                                : flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext()
                                  )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={enhancedColumns.length}
                      className="h-24 text-center border-r-0"
                    >
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Pagination */}
      {effectivePagination && (
        <div className="flex items-center justify-between space-x-2 py-4 px-4 border-t bg-muted/10">
          <div className="flex-1 text-xs text-muted-foreground">
            {enableRowSelection
              ? `${selectedRows.length} of ${
                  table.getFilteredRowModel().rows.length
                } row(s) selected.`
              : `${table.getFilteredRowModel().rows.length} row(s) total.`}
          </div>
          <div className="flex items-center space-x-6 lg:space-x-8">
            <div className="flex items-center space-x-2">
              <Label className="text-xs font-medium">Rows per page</Label>
              <Select
                value={`${table.getState().pagination.pageSize}`}
                onValueChange={(value) => {
                  table.setPageSize(Number(value));
                }}
              >
                <SelectTrigger className="h-7 w-[60px] text-xs">
                  <SelectValue
                    placeholder={table.getState().pagination.pageSize}
                  />
                </SelectTrigger>
                <SelectContent side="top">
                  {[10, 20, 30, 40, 50].map((pageSize) => (
                    <SelectItem key={pageSize} value={`${pageSize}`}>
                      {pageSize}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex w-[90px] items-center justify-center text-xs font-medium">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {table.getPageCount()}
            </div>
            <div className="flex items-center space-x-1">
              <Button
                variant="outline"
                className="hidden h-7 w-7 p-0 lg:flex"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Go to first page</span>
                <ChevronsLeft className="h-3 w-3" />
              </Button>
              <Button
                variant="outline"
                className="h-7 w-7 p-0"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Go to previous page</span>
                <ChevronLeft className="h-3 w-3" />
              </Button>
              <Button
                variant="outline"
                className="h-7 w-7 p-0"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Go to next page</span>
                <ChevronRight className="h-3 w-3" />
              </Button>
              <Button
                variant="outline"
                className="hidden h-7 w-7 p-0 lg:flex"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Go to last page</span>
                <ChevronsRight className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
