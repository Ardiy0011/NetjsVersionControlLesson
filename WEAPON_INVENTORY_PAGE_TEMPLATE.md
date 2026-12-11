# GWMS Weapon Inventory Page - Template Documentation

## Overview
This document serves as a comprehensive template for creating professional, military-grade inventory management pages in the Gun and Weapon Management System (GWMS). The weapon inventory page demonstrates the complete implementation of a glass-morphism themed interface with CRUD operations, advanced filtering, and modal interactions.

## Architecture Overview

### 1. Technology Stack
- **Framework**: Next.js 15.4.5 with React 18
- **Styling**: Tailwind CSS with glass-morphism effects
- **UI Components**: shadcn/ui component library
- **Icons**: Lucide React icons and Tabler Icons
- **Data Management**: Custom CRUD operations with TypeScript
- **State Management**: React useState and useRef hooks

### 2. File Structure
```
app/weapon/
├── page.tsx                    # Main inventory page
components/weapon/
├── weapon-movement-modal.tsx   # Movement history modal
├── weapon-inspection-modal.tsx # Inspection history modal
├── weapon-movement-form-modal.tsx  # Movement form
└── weapon-inspection-form-modal.tsx # Inspection form
components/forms/admin-setups/weapon/
└── weaponform.tsx             # Main weapon registration form
```

## Page Structure Template

### 1. Import Dependencies
```tsx
"use client"

import React, { useState, useRef } from "react"
// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

// Icons
import { Plus, Edit, RefreshCw, Shield, Search, Filter } from "lucide-react"

// Data Table
import { ReusableDataTable } from "@/components/ui/reusable-data-table"
import { ColumnDef } from "@tanstack/react-table"

// CRUD Operations
import { useBaseCrudOperations, createEntityConfig } from "@/config/FormMethods/ModelOperations"
import { useFormOperations } from "@/config/FormMethods/UseFormOperations"

// Types and Forms
import { Weapon } from "@/types/weapon"
import WeaponForm from "@/components/forms/admin-setups/weapon/weaponform"

// Modals
import { WeaponMovementModal, WeaponMovementModalHandle } from "@/components/weapon/weapon-movement-modal"
import { WeaponInspectionModal, WeaponInspectionModalHandle } from "@/components/weapon/weapon-inspection-modal"
```

### 2. Component State Management
```tsx
export default function InventoryPage() {
  // Selection and filtering state
  const [selectedRows, setSelectedRows] = useState<Weapon[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  // Modal control state
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [inspectionModalOpen, setInspectionModalOpen] = useState(false);
  
  // Modal refs for imperative control
  const weaponMovementRef = useRef<WeaponMovementModalHandle>(null);
  const inspectionModalRef = useRef<WeaponInspectionModalHandle>(null);
```

### 3. CRUD Operations Setup
```tsx
  // Entity configuration
  const config = createEntityConfig("Weapon", "weapons", {
    autoLoad: true,
  });

  // Form operations
  const formOperations = useFormOperations<Weapon>();

  // Base CRUD operations
  const {
    handleNewRecord,
    handleEditRecord,
    modalOpen,
    setModalOpen,
    modalTitle,
    formMode,
    isLoading,
    data: selectedWeapon,
    setData: setSelectedWeapon,
    collection: weapons,
    handleSave,
    form
  } = useBaseCrudOperations<Weapon>({
    config,
    formOperations,
  });
```

## Glass-Morphism Styling System

### 1. Core Theme Colors
```css
/* Primary Gradient */
bg-gradient-to-r from-green-700 to-teal-600

/* Glass Effects */
bg-white/20 backdrop-blur-lg border border-white/30  /* Modal backdrop */
bg-white/10 backdrop-blur-md                         /* Content sections */
bg-white/20 backdrop-blur-sm                         /* Data containers */

/* Text Colors */
text-white          /* Headers on gradient backgrounds */
text-gray-800       /* Primary content text */
text-gray-600       /* Secondary text */
text-green-700      /* Action buttons and links */
```

### 2. Component Structure Template
```tsx
<Card className="relative overflow-hidden shadow-2xl border-0 p-0">
  {/* Header with gradient */}
  <CardHeader className="relative flex flex-row items-center justify-between bg-gradient-to-r from-green-700 to-teal-600 text-white m-0 p-6 rounded-t-lg">
    <div>
      <CardTitle className="text-white flex items-center gap-2">
        <Shield className="h-5 w-5" />
        Page Title
      </CardTitle>
      <CardDescription className="text-green-100">
        Page Description
      </CardDescription>
    </div>
  </CardHeader>
  
  {/* Content with glass morphism */}
  <CardContent className="relative p-0">
    {/* Glass background layers */}
    <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-green-50/40 to-teal-50/30 backdrop-blur-md"></div>
    <div className="absolute inset-0 bg-white/20 backdrop-blur-lg"></div>
    
    {/* Content sections with proper z-index */}
    <div className="relative z-10 p-6 space-y-6">
      <!-- Content sections here -->
    </div>
  </CardContent>
</Card>
```

## Section Templates

### 1. Search and Filter Section
```tsx
<div className="p-4 border border-white/30 rounded-lg bg-white/10 backdrop-blur-sm shadow-sm">
  <div className="flex flex-col md:flex-row gap-4">
    {/* Search Input */}
    <div className="flex-1">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-teal-600" />
        <Input
          placeholder="Search by serial number, model, type, or location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-white/40 border-white/50 text-gray-800 placeholder:text-gray-600 backdrop-blur-sm focus:bg-white/50 focus:border-teal-500 shadow-sm"
        />
      </div>
    </div>
    
    {/* Filter Controls */}
    <div className="flex gap-2">
      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className="px-3 py-2 bg-white/40 border border-white/50 rounded-md text-sm text-gray-800 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white/50 shadow-sm"
      >
        <option value="all">All Status</option>
        <option value="active">Active</option>
        <option value="maintenance">Maintenance</option>
        <option value="decommissioned">Decommissioned</option>
      </select>
      
      <Button variant="outline" size="sm" className="bg-white/30 border-white/50 text-green-700 hover:bg-white/40 hover:text-green-800 hover:border-white/60 backdrop-blur-sm shadow-sm">
        <Filter className="h-4 w-4 mr-2" />
        More Filters
      </Button>
    </div>
  </div>
</div>
```

### 2. Action Buttons Section
```tsx
<div className="p-4 border border-white/30 rounded-lg bg-white/10 backdrop-blur-sm shadow-sm">
  <div className="flex flex-wrap gap-3">
    {/* Primary Action - Always visible */}
    <Button 
      onClick={handleCreate} 
      className="gap-2 bg-teal-600 hover:bg-teal-700 text-white shadow-md border-0" 
      disabled={isLoading}
    >
      <Plus className="h-4 w-4" />
      Add New Item
    </Button>
    
    {/* Secondary Actions - Selection dependent */}
    <Button 
      onClick={() => selectedRows.length === 1 && handleEdit()} 
      className="gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-md border-0" 
      disabled={isLoading || selectedRows.length !== 1}
    >
      <Edit className="h-4 w-4" />
      View / Edit
    </Button>
    
    {/* Tertiary Actions - Color coded */}
    <Button 
      className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg border-0" 
      disabled={selectedRows.length !== 1}
    >
      <RefreshCw className="h-4 w-4" />
      Specific Action
    </Button>
  </div>
</div>
```

### 3. Data Table Section
```tsx
<div className="border border-white/30 rounded-lg bg-white/20 backdrop-blur-sm shadow-sm overflow-hidden">
  <ReusableDataTable
    columns={columns}
    data={items || []}
    searchKey="primaryField"
    searchPlaceholder="Search items..."
    enableSearch={false} // Disabled since we have external search
    enableColumnVisibility={true}
    enablePagination={true}
    pageSize={10}
    enableRowSelection={true}
    selectionMode="single"
    selectedRows={selectedRows}
    onSelectionChange={handleSelectionChange}
    rowIdAccessor="id"
    defaultColumnWidth={100}
  />
</div>
```

## Modal Templates

### 1. Main CRUD Modal
```tsx
<Dialog open={modalOpen} onOpenChange={setModalOpen}>
  <DialogContent className="max-w-4xl w-[90%] h-[85vh] flex flex-col p-0 my-auto overflow-hidden shadow-2xl">
    {/* Glass-morphism background */}
    <div className="absolute inset-0 bg-white/20 backdrop-blur-lg border border-white/30 rounded-lg"></div>
    
    {/* Header */}
    <DialogHeader className="relative px-6 py-4 border-b border-white/30 bg-gradient-to-r from-green-700 to-teal-600">
      <DialogTitle className="text-white flex items-center gap-2">
        <Shield className="h-5 w-5" />
        {modalTitle}
      </DialogTitle>
    </DialogHeader>
    
    {/* Scrollable content */}
    <div className="relative flex-1 overflow-y-auto px-6 py-4 bg-white/10 backdrop-blur-md">
      <!-- Form content here -->
    </div>
    
    {/* Footer */}
    <div className="relative border-t border-white/30 px-6 py-4 bg-white/20 backdrop-blur-lg flex flex-wrap justify-end gap-3 mt-auto">
      <Button variant="ghost" onClick={() => setModalOpen(false)} className="text-green-700 hover:text-green-800 hover:bg-white/30 backdrop-blur-sm">
        Cancel
      </Button>
      <Button className="bg-green-700 hover:bg-green-800 text-white shadow-lg">
        Save Changes
      </Button>
    </div>
  </DialogContent>
</Dialog>
```

### 2. Detail Modal (Movement/Inspection Style)
```tsx
<Dialog open={open} onOpenChange={onOpenChange} modal={true}>
  <DialogContent className="max-w-7xl w-[95%] h-[90vh] flex flex-col p-0 my-auto overflow-hidden shadow-2xl">
    {/* Glass background */}
    <div className="absolute inset-0 bg-white/20 backdrop-blur-lg border border-white/30 rounded-lg"></div>
    
    {/* Header */}
    <DialogHeader className="relative px-6 py-4 border-b border-white/30 bg-gradient-to-r from-green-700 to-teal-600">
      <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
        <RefreshCw className="h-5 w-5" />
        Detail Modal Title
      </DialogTitle>
    </DialogHeader>
    
    {/* Info section */}
    <div className="relative px-6 py-4 bg-white/10 backdrop-blur-md border-b border-white/30">
      <!-- Entity information display -->
    </div>
    
    {/* Controls section */}
    <div className="relative px-6 py-4 bg-white/10 backdrop-blur-md border-b border-white/30">
      <!-- Action buttons and filters -->
    </div>
    
    {/* Content area */}
    <div className="relative flex-1 overflow-y-auto px-6 py-4 bg-white/10 backdrop-blur-md">
      <!-- Data table or content -->
    </div>
    
    {/* Footer */}
    <div className="relative border-t border-white/30 px-6 py-4 bg-white/20 backdrop-blur-lg flex flex-wrap justify-between gap-3 mt-auto">
      <div className="text-sm text-gray-600">
        Status information
      </div>
      <Button variant="outline" className="bg-white/20 border-white/40 text-green-700 hover:bg-white/30 hover:text-green-800 backdrop-blur-sm">
        Close
      </Button>
    </div>
  </DialogContent>
</Dialog>
```

## Column Definition Template

```tsx
const columns: ColumnDef<EntityType>[] = [
  { 
    accessorKey: 'primaryField',
    header: 'Primary Field' 
  },
  { 
    accessorKey: 'secondaryField',
    header: 'Secondary Field' 
  },
  { 
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.original?.status;
      const statusConfig = {
        'active': { 
          variant: 'default' as const, 
          className: 'bg-green-700 hover:bg-green-800 text-white' 
        },
        'maintenance': { 
          variant: 'secondary' as const, 
          className: 'bg-yellow-600 hover:bg-yellow-700 text-white' 
        },
        'inactive': { 
          variant: 'outline' as const, 
          className: 'border-red-500 text-red-700 bg-red-50' 
        }
      };
      
      const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.active;
      
      return (
        <Badge variant={config.variant} className={config.className}>
          {status?.charAt(0).toUpperCase() + status?.slice(1)}
        </Badge>
      );
    }
  },
];
```

## Event Handlers Template

```tsx
// Selection handling
const handleSelectionChange = (selectedItems: EntityType[]) => {
  setSelectedEntity(selectedItems[0]);
  setSelectedRows(selectedItems);
};

// CRUD operations
const handleCreate = () => {
  formOperations.resetForm();
  handleSelectionChange([]);
  handleNewRecord();
};

const handleEdit = () => {
  setSelectedEntity(selectedEntity);
  handleEditRecord();
};

// Modal operations
const handleOpenModal = (modalType: string) => {
  if (selectedRows.length === 1) {
    switch(modalType) {
      case 'movement':
        setMovementModalOpen(true);
        setTimeout(() => {
          movementModalRef.current?.fetchData();
        }, 100);
        break;
      case 'inspection':
        setInspectionModalOpen(true);
        setTimeout(() => {
          inspectionModalRef.current?.fetchData();
        }, 100);
        break;
    }
  }
};
```

## Color Scheme Reference

### Primary Colors
- **Teal**: `teal-600`, `teal-700` - Primary actions, highlights
- **Green**: `green-700`, `green-800` - Success states, confirm actions
- **Blue**: `blue-600`, `blue-700` - Information, view/edit actions
- **Emerald**: `emerald-600`, `emerald-700` - Secondary actions
- **Amber**: `amber-600`, `amber-700` - Warning/maintenance actions

### Glass Effects
- **Modal Backdrop**: `bg-white/20 backdrop-blur-lg`
- **Content Sections**: `bg-white/10 backdrop-blur-md`
- **Form Elements**: `bg-white/40 border-white/50`
- **Containers**: `bg-white/20 backdrop-blur-sm`

## Best Practices

### 1. State Management
- Use `useState` for component-level state
- Use `useRef` for modal imperative controls
- Implement proper loading states
- Handle error states gracefully

### 2. Accessibility
- Include proper ARIA labels
- Ensure keyboard navigation
- Maintain color contrast ratios
- Provide screen reader support

### 3. Performance
- Implement proper memoization for expensive operations
- Use lazy loading for modals
- Optimize data fetching with proper caching
- Minimize re-renders with proper dependency arrays

### 4. Responsive Design
- Use Tailwind's responsive utilities (`md:`, `lg:`)
- Implement mobile-first approach
- Test on various screen sizes
- Ensure touch-friendly interface

## Implementation Checklist

### Page Setup
- [ ] Import all required dependencies
- [ ] Setup state management
- [ ] Configure CRUD operations
- [ ] Define column structure
- [ ] Implement event handlers

### Styling
- [ ] Apply glass-morphism theme
- [ ] Implement responsive design
- [ ] Add proper spacing and typography
- [ ] Configure color scheme
- [ ] Test accessibility

### Functionality
- [ ] Implement search and filtering
- [ ] Setup data table with selection
- [ ] Create CRUD modals
- [ ] Add action buttons
- [ ] Test all interactions

### Modals
- [ ] Create detail modals (if needed)
- [ ] Implement form modals
- [ ] Add proper validation
- [ ] Test modal interactions
- [ ] Ensure proper cleanup

This template provides a comprehensive foundation for creating professional, military-grade inventory pages in the GWMS system. Follow this structure to maintain consistency and quality across all modules.
