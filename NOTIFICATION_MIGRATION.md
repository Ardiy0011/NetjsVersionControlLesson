# Notification System Migration Guide

This document outlines the migration from `@sibaui/components` to **Sonner** (shadcn/ui compatible) for toast notifications and confirmation dialogs.

## Changes Made

### 1. Updated Dependencies
- **Removed**: `@sibaui/components` imports
- **Added**: `sonner` toast library (already installed)
- **Enhanced**: shadcn/ui Dialog component for confirmations

### 2. Updated Hooks

#### `useNotifications()`
Now uses Sonner for all toast notifications:

```tsx
const notifications = useNotifications();

// Basic notifications
notifications.success("Operation successful!");
notifications.error("Something went wrong");
notifications.info("Here's some information");
notifications.warning("Please be careful");

// Modal-based confirmation (new)
notifications.confirm("Are you sure?", () => {
  console.log("Confirmed!");
});

// Advanced confirmation with custom options
notifications.confirm(
  "This action cannot be undone. Are you sure you want to delete this item?",
  () => {
    // Handle confirmation
    console.log("Item deleted!");
  },
  {
    title: "Delete Confirmation",
    confirmText: "Delete",
    cancelText: "Cancel",
    variant: "destructive" // or "default"
  }
);

// Promise-based notifications
notifications.promise(apiCall, {
  loading: "Processing...",
  success: "Done!",
  error: (error) => `Error: ${error.message}`
});

// Action toasts
notifications.action("Saved to draft", "Publish", () => {
  notifications.success("Published!");
});

// Important: Include the ConfirmationDialogComponent in your component
function MyComponent() {
  const notifications = useNotifications();
  
  return (
    <div>
      {/* Your component content */}
      <notifications.ConfirmationDialogComponent />
    </div>
  );
}
```

#### `useRequestLoader()`
Enhanced with Sonner loading toasts:

```tsx
const loader = useRequestLoader();

// Show loading toast
const toastId = loader.showRequestLoader("Loading data...");

// Update loading message
loader.updateRequestLoader(toastId, "Still loading...");

// Hide when done
loader.hideRequestLoader(toastId);
```

### 3. Advanced Confirmation Dialog

For more sophisticated confirmations, use the new `useConfirmationDialog` hook:

```tsx
import { useConfirmationDialog } from "@/components/ui/confirmation-dialog";

const { showConfirmation, ConfirmationDialogComponent } = useConfirmationDialog();

// Show confirmation dialog
showConfirmation({
  title: "Delete Item",
  message: "This action cannot be undone.",
  confirmText: "Delete",
  cancelText: "Cancel",
  variant: "destructive", // or "default"
  onConfirm: () => {
    // Handle confirmation
  }
});

// Don't forget to render the component
return (
  <div>
    {/* Your other content */}
    <ConfirmationDialogComponent />
  </div>
);
```

## Setup Requirements

### 1. Toaster Component
The `Toaster` component has been added to the root layout (`app/layout.tsx`):

```tsx
import { Toaster } from "@/components/ui/sonner";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
```

### 2. Theme Integration
The Sonner toaster automatically adapts to your theme using `next-themes`.

## Features

### Toast Notifications
- ✅ Success, error, info, warning toasts
- ✅ Custom duration settings
- ✅ Promise-based toasts for async operations
- ✅ Action toasts with clickable buttons
- ✅ Loading states
- ✅ Dark/light theme support

### Modal Confirmations
- ✅ Beautiful modal dialogs instead of browser alerts
- ✅ Customizable titles, messages, and button text
- ✅ Support for destructive and default variants
- ✅ Loading states during confirmation actions
- ✅ Consistent theming with the rest of the application

### Confirmation Dialogs
- ✅ Simple browser confirm (for quick confirmations)
- ✅ Advanced shadcn/ui dialog with custom styling
- ✅ Loading states during confirmation actions
- ✅ Destructive and default variants
- ✅ Customizable text and actions

## Migration Steps

1. Replace all `@sibaui/components` notification imports with the new hooks
2. Update confirmation dialogs to use either simple `confirm()` or advanced `useConfirmationDialog()`
3. Replace loading indicators with `useRequestLoader()` hook
4. Test all notification flows

## Example Usage

See `examples/notification-examples.tsx` for a complete demonstration of all features.

## Benefits

- **Lighter bundle**: Removed dependency on `@sibaui/components`
- **Better UX**: Modern toast animations and styling
- **More flexible**: Multiple confirmation dialog options
- **Theme aware**: Automatic dark/light mode support
- **Type safe**: Full TypeScript support
- **Customizable**: Easy to extend and modify
