# Using Base CRUD Operations - Complete Guide

## Overview
The base CRUD operations provide a consistent, reusable pattern for handling forms and entity management across your application. This guide shows how to integrate them properly.

## Key Components

### 1. FormOperations Interface
This bridges your form library (react-hook-form) with the base CRUD system:

```tsx
const formOperations = {
  fillForm: (data: YourEntity) => {
    // Fill the form with entity data
    form.reset(data)
  },
  resetForm: () => {
    // Reset form to initial state
    form.reset(defaultValues)
  },
  getFormValues: async (): Promise<YourEntity | null> => {
    // Validate and return form data
    const isValid = await form.trigger()
    if (!isValid) return null
    return form.getValues() as YourEntity
  },
  validateForm: () => form.trigger(),
  form
}
```

### 2. Entity Configuration
Configure how your entity behaves:

```tsx
const config = createEntityConfig("EntityName", "api-route", {
  autoLoad: false, // Set to true for automatic data loading
  parentId: "parent-id", // For nested entities
  foreignKeyField: "parentId" // Foreign key field name
})
```

### 3. Base CRUD Hook Usage
Integrate everything together:

```tsx
const crudOps = useBaseCrudOperations<YourEntity>({
  config,
  formOperations,
  initialData,
})
```

## Implementation Patterns

### Pattern 1: Form Component with Base CRUD

```tsx
export function EntityForm({ initialData, mode, onSubmit, onCancel }) {
  const form = useForm<EntityFormData>({
    resolver: zodResolver(schema),
    defaultValues: { ...defaults, ...initialData },
  })

  // Create form operations
  const formOperations = {
    fillForm: (data) => form.reset(convertToFormData(data)),
    resetForm: () => form.reset(defaults),
    getFormValues: async () => {
      const isValid = await form.trigger()
      return isValid ? convertToEntity(form.getValues()) : null
    },
    validateForm: () => form.trigger(),
    form
  }

  const config = createEntityConfig("Entity", "entities", { autoLoad: false })
  
  const { handleSave, isLoading } = useBaseCrudOperations({
    config,
    formOperations,
    initialData,
  })

  const handleSubmit = async () => {
    const data = await formOperations.getFormValues()
    if (data) {
      onSubmit ? onSubmit(data) : await handleSave()
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }}>
      {/* Your form fields */}
      <button disabled={isLoading}>Save</button>
    </form>
  )
}
```

### Pattern 2: Page Component with Base CRUD

```tsx
export function EntityListPage() {
  const config = createEntityConfig("Entity", "entities")
  
  const {
    collection,
    handleNewRecord,
    handleEditRecord,
    handleDeleteRecord,
    modalOpen,
    setModalOpen,
    modalTitle,
    formMode,
    selectedEntity
  } = useBaseCrudOperations({
    config,
    formOperations: simpleFormOps,
  })

  return (
    <div>
      <Button onClick={handleNewRecord}>Add New</Button>
      <DataTable 
        data={collection}
        onEdit={handleEditRecord}
        onDelete={handleDeleteRecord}
      />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}>
        <EntityForm mode={formMode} initialData={selectedEntity} />
      </Modal>
    </div>
  )
}
```

### Pattern 3: Reusable Entity Hook

```tsx
export const useEntityCrud = (initialData?: Partial<Entity>) => {
  const form = useForm<EntityFormData>({
    resolver: zodResolver(entitySchema),
    defaultValues: { ...entityDefaults, ...initialData },
  })

  const formOperations = createEntityFormOperations(form)
  const config = createEntityConfig("Entity", "entities")
  
  const crudOps = useBaseCrudOperations({
    config,
    formOperations,
    initialData,
  })

  return {
    form,
    formErrors: form.formState.errors,
    isFormValid: form.formState.isValid,
    ...crudOps,
  }
}

// Usage:
const entityOps = useEntityCrud(initialData)
```

## Benefits of Using Base CRUD Operations

### 1. **Consistency**
- Standardized patterns across all entities
- Consistent error handling and notifications
- Uniform API integration

### 2. **Reusability**
- Same pattern works for any entity
- Shared validation and form handling
- Common CRUD operations

### 3. **Maintainability**
- Centralized business logic
- Easy to update and extend
- Type-safe operations

### 4. **Developer Experience**
- Less boilerplate code
- Clear separation of concerns
- Built-in loading states and error handling

## Advanced Features

### Custom Notifications
```tsx
const customNotifications = () => ({
  success: (msg) => toast.success(msg),
  error: (msg) => toast.error(msg),
  info: (msg) => toast.info(msg),
  warning: (msg) => toast.warn(msg),
  confirm: (msg, callback) => {
    if (confirm(msg)) callback()
  }
})

const crudOps = useBaseCrudOperations({
  config,
  formOperations,
  notificationsHook: customNotifications,
})
```

### Parent-Child Relationships
```tsx
const config = createEntityConfig("ChildEntity", "child-entities", {
  parentId: parentEntity.id,
  foreignKeyField: "parentId"
})
```

### Custom API Handling
```tsx
const customRequestLoader = () => ({
  // Custom API request handling
  request: async (config) => {
    // Your custom API logic
  }
})
```

## Migration Strategy

1. **Start with new forms**: Use base CRUD for new entity forms
2. **Gradual migration**: Migrate existing forms one by one
3. **Shared patterns**: Extract common form operations to hooks
4. **Type safety**: Ensure proper TypeScript integration

## Best Practices

1. **Type Safety**: Always use proper TypeScript types
2. **Validation**: Use Zod or similar for form validation
3. **Error Handling**: Implement proper error boundaries
4. **Loading States**: Use the built-in loading states
5. **Separation**: Keep form logic separate from business logic

## Files Reference

- `components/forms/country/country-form-new.tsx` - Refactored country form
- `app/admin/country/base-crud-example.tsx` - Complete page example
- `examples/BaseCrudOperationsExample.tsx` - Pattern examples
- `config/FormMethods/ModelOperations.tsx` - Base CRUD implementation

This approach provides a solid foundation for scalable form and entity management.
