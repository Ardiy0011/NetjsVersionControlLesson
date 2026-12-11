# Country Setup Form

This document explains the React Hook Form implementation for the country setup feature using shadcn/ui components.

## Overview

The Country Setup form allows administrators to create and manage countries in the system. It includes comprehensive validation, auto-generation features, and a user-friendly interface.

## Features

### Form Fields
- **Country Name**: Text input with 2-100 character validation (maps to `name`)
- **Country Code**: 2-10 character alphanumeric code with auto-generation (maps to `code`)
- **Description**: Required text field for country description (maps to `description`)
- **Currency**: Dropdown selection from currency list using currency IDs (maps to `currencyId`)

### Information Fields (Read-only)
- **ID**: Unique identifier (UUID format)
- **Created By**: User who created the country record
- **Modified By**: User who last modified the country record  
- **Created Date**: Timestamp of creation
- **Modified Date**: Timestamp of last modification

### Validation
- **Real-time validation** using `mode: "onChange"`
- **Regex validation** for country codes (alphanumeric, hyphens, underscores)
- **Required field validation** with custom error messages
- **Character limits** and format enforcement
- **Currency selection** from predefined list of currencies

### Auto-Generation Features
- **Country Code**: Auto-generated from country name (first 3 letters of words, separated by underscores)
- **Uppercase enforcement** for codes
- **Special character handling** (underscores for spaces, alphanumeric only)

### Form Handling
- **React Hook Form** with Zod validation
- **TypeScript** for type safety
- **Modal-based interface** using shadcn/ui Dialog
- **Controller components** for shadcn/ui integration
- **Loading states** and error handling
- **Toast notifications** for user feedback

## Implementation Details

### Dependencies
```json
{
  "react-hook-form": "^7.62.0",
  "@hookform/resolvers": "^5.2.1",
  "zod": "^4.0.14"
}
```

### File Structure
```
components/
  forms/
    country-form.tsx          # Main form component
    country-modal.tsx         # Modal wrapper for form
    delete-country-modal.tsx  # Delete confirmation modal
  ui/
    dialog.tsx               # Dialog component for modals
types/
  country.ts                 # TypeScript type definitions
app/
  admin/
    country/
      page.tsx              # Country management page
      layout.tsx            # Country layout wrapper
```

### Zod Schema
```typescript
const countryFormSchema = z.object({
  code: z.string().min(2).max(10).regex(/^[A-Z0-9_-]+$/),
  name: z.string().min(2).max(100),
  description: z.string().min(1).max(500),
  currencyId: z.string().min(1),
})
```

### API Structure
```typescript
interface Country {
  id?: string                    // UUID
  createdBy?: string            // User email/ID
  modifiedBy?: string           // User email/ID  
  createdDate?: string          // ISO date string
  modifiedDate?: string         // ISO date string
  code: string                  // Country code (form field)
  name: string                  // Country name (form field)
  description: string           // Description (form field)
  currencyId: string            // Currency ID (form field)
  currency?: Currency           // Populated currency object
}
```

### Key Components Used
- `Dialog` - Modal containers for forms
- `Input` - Text inputs with validation
- `Select` - Dropdown selections
- `Checkbox` - Boolean toggles
- `Button` - Form actions and triggers
- `Label` - Accessible form labels
- `Card` - Content containers
- `Table` - Data display

## Usage

### Navigate to Country Setup
1. Go to `/admin/country`
2. Click "Add Country" button (opens modal)
3. Fill out the form fields
4. Submit to create a new country

### Edit Country
1. In the countries list, click the Edit button (pencil icon)
2. Modal opens with pre-filled form data
3. Make your changes
4. Submit to update the country

### Delete Country
1. In the countries list, click the Delete button (trash icon)
2. Confirmation modal appears
3. Confirm deletion to remove the country

### Auto-Generation Example
1. Type "United States of America" in Country Name
2. Country Code auto-fills with "UNI_STA_AME" 
3. User can adjust as needed (e.g., "USA")
4. Description can provide additional context

### Validation Examples
- Country Code: Must be 2-10 characters, alphanumeric with hyphens/underscores
- Description: Required field with 1-500 characters
- Currency: Must select from available currency list
- All fields are validated in real-time
- Submit button disabled during submission

## Best Practices

### Form State Management
- Use `Controller` for complex components (Select, Checkbox)
- Use `register` for simple inputs
- Implement proper error handling and loading states

### User Experience
- Real-time validation feedback
- Auto-generation reduces manual entry
- Clear error messages
- Loading indicators during submission

### Type Safety
- Full TypeScript integration
- Zod schema provides runtime validation
- Type-safe form values throughout

## Customization

### Adding New Currencies
```typescript
const currencies: Currency[] = [
  // Add new currency
  { id: "13", code: "SEK", name: "Swedish Krona", symbol: "kr" },
  // ... existing currencies
]
```

### Extending Form Fields
```typescript
const countryFormSchema = z.object({
  // Add new field
  region: z.string().optional(),
  population: z.number().optional(),
  // ... existing fields
})
```

## Testing

The form can be tested by:
1. Starting the dev server: `npm run dev`
2. Navigating to `http://localhost:3000/admin/country`
3. Testing form validation and submission
4. Checking browser console for form data output

## Future Enhancements

- **API Integration**: Connect to actual backend endpoints
- **Data Persistence**: Real database operations
- **Bulk Import**: CSV/Excel import functionality
- **Search and Filter**: Enhanced country list management
- **Audit Trail**: Track changes and modifications
- **Pagination**: Handle large datasets efficiently
- **Export Functionality**: Export country data to various formats
