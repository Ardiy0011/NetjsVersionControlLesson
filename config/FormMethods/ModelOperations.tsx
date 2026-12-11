"use client"
import { useNotifications, useRequestLoader } from "@/config/hooks/notification.hooks";
import { BaseEntity } from "@/types/base-entity";
import { useBaseSetup } from "@/hooks/use-base-setup";
import { useState } from "react";

/**
 * Configuration options for entity CRUD operations
 */
export interface EntityConfig {
  /** Display name for the entity (e.g., "Country", "User", "Product") */
  entityName: string;
  /** API route for the entity (e.g., "countries", "users") */
  apiRoute: string;
  /** Whether to automatically load data on initialization */
  autoLoad?: boolean;
  /** Parent entity ID for nested entities */
  parentId?: string;
  /** Foreign key field name for parent relationship */
  foreignKeyField?: string;
}

/**
 * Form operations interface for generic form handling
 */
export interface FormOperations<T> {
  /** Fill form with data */
  fillForm: (data: T) => void;
  /** Reset form to initial state */
  resetForm: () => void;
  /** Get current form values */
  getFormValues: () => Promise<T | null>;
  /** Form instance (react-hook-form or similar) */
  form?: unknown;
  /** Validate form and return validation state */
  validateForm?: () => Promise<boolean>;
}

/**
 * Return type for the base CRUD operations hook
 */
export type UseBaseCrudOperationsReturn<T extends BaseEntity> = {
  /** Current entity instance */
  data: T;
  /** Save or update current entity */
  handleSave: () => Promise<void>;
  /** Initialize new entity creation */
  handleNewRecord: () => void;
  /** Edit selected entity */
  handleEditRecord: () => void;
  /** Delete selected entity */
  handleDeleteRecord: () => void;
  /** Entity collection for display */
  collection: T[];
  /** Modal open state */
  modalOpen: boolean;
  /** Set modal open state */
  setModalOpen: (value: boolean) => void;
  /** Form instance */
  form: unknown;
  /** Set current entity data */
  setData: (data: T) => void;
  /** Fill form with entity data */
  fillForm: (data: T) => void;
  /** View entity record */
  viewRecord: (data?: T) => void;
  /** Base setup operations from sibaui/core */
  baseSetup: ReturnType<typeof useBaseSetup<T>>;
  /** Current form mode */
  formMode: "new" | "edit" | undefined;
  /** Clear form data */
  clearForm: () => void;
  /** Current modal title */
  modalTitle: string;
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  error: string | null;
};

/**
 * Props for base CRUD operations hook
 */
export interface UseBaseCrudOperationsProps<T extends BaseEntity> {
  /** Entity configuration */
  config: EntityConfig;
  /** Form operations implementation */
  formOperations: FormOperations<T>;
  /** Initial data for new entities */
  initialData?: Partial<T>;

  /** Base path for API requests */
  basePath?: string;
  /** Notification hook factory */
  notificationsHook?: () => ReturnType<typeof useNotifications>;
  /** Request loader hook factory */
  requestLoaderHook?: () => ReturnType<typeof useRequestLoader>;
}






/**
 * Enhanced hook for base CRUD operations with better type safety and flexibility
 */
export const useBaseCrudOperations = <T extends BaseEntity>({
  config,
  formOperations,
  initialData = {} as Partial<T>,
  basePath =  "",
  notificationsHook = useNotifications,
  requestLoaderHook = useRequestLoader
}: UseBaseCrudOperationsProps<T>): UseBaseCrudOperationsReturn<T> => {
  // State management
  const [modalOpen, setModalOpen] = useState(false);
  const [data, setData] = useState<T>({ ...initialData } as T);
  const [formState, setFormState] = useState<"new" | "edit">();
  const [modalTitle, setModalTitle] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hooks
  const notifications = notificationsHook();
  const requestLoader = requestLoaderHook();

  // Base setup for CRUD operations
  const baseSetup = useBaseSetup(
    config.apiRoute,
    data,
    config.autoLoad ?? true,
    notifications,
    requestLoader,
    formOperations.resetForm,
    basePath
  );

  /**
   * Clear form and reset data
   */
  const clearForm = () => {
    formOperations.resetForm();
    setData({ ...initialData } as T);
    setError(null);
  };

  /**
   * Fill form with provided data
   */
  const fillForm = (entityData: T) => {
    formOperations.resetForm();
    formOperations.fillForm(entityData);
    setData(entityData);
  };

  /**
   * View/edit record
   */
  const viewRecord = (entityData: T = data) => {
    fillForm(entityData);
    setFormState("edit");
    setModalOpen(true);
    setModalTitle(`Edit ${config.entityName}`);
  };

  /**
   * Initialize new record creation
   */
  const handleNewRecord = () => {
    clearForm();
    setModalOpen(true);
    setFormState("new");
    setModalTitle(`Add ${config.entityName}`);
  };

  /**
   * Edit selected record
   */
  const handleEditRecord = () => {
    if (!data || !Object.keys(data).length) {
      notifications.info(`Please select a ${config.entityName.toLowerCase()} to edit`);
      return;
    }
    viewRecord();
  };

  /**
   * Save or update record with enhanced error handling
   */
  const handleSave = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      // Validate form if validation is available
      if (formOperations.validateForm) {
        const isValid = await formOperations.validateForm();
        if (!isValid) {
          notifications.warning("Please fix form validation errors");
          return;
        }
      }

      const formData = await formOperations.getFormValues();
      if (!formData || !Object.keys(formData).length) {
        notifications.info("Please fill the form");
        return;
      }

      if (formState === "new") {
        await baseSetup.addHandler(
          formData,
          (entity) => {
            entity.createdBy = "user";
            // Handle parent-child relationships with type safety
            if (config.parentId && config.foreignKeyField) {
              (entity as Record<string, unknown>)[config.foreignKeyField] = config.parentId;
            }
          },
          () => {
            clearForm();
            setModalOpen(false);
            notifications.success(`${config.entityName} created successfully`);
          }
        );
      } else {
        await baseSetup.updateHandler(
          formData,
          (entity) => {
            entity.modifiedBy = "user";
          },
          () => {
            setModalOpen(false);
            notifications.success(`${config.entityName} updated successfully`);
          }
        );
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      notifications.error(`Failed to save ${config.entityName.toLowerCase()}: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Delete selected record
   */
  const handleDeleteRecord = () => {
    if (!data || !Object.keys(data).length) {
      notifications.info(`Please select a ${config.entityName.toLowerCase()} to delete`);
      return;
    }

    notifications.confirm(
      `Are you sure you want to delete this ${config.entityName.toLowerCase()}?`,
      async () => {
        try {
          setIsLoading(true);
          await baseSetup.deleteHandler(data, (entity) => {
            entity.modifiedBy = "user";
          });
          clearForm();
          notifications.success(`${config.entityName} deleted successfully`);
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'An error occurred';
          notifications.error(`Failed to delete ${config.entityName.toLowerCase()}: ${errorMessage}`);
        } finally {
          setIsLoading(false);
        }
      },
      {
        title: "Delete Confirmation",
        confirmText: "Delete",
        cancelText: "Cancel",
        variant: "destructive"
      }
    );
  };

  return {
    data,
    handleSave,
    handleNewRecord,
    handleEditRecord,
    handleDeleteRecord,
    collection: (config.autoLoad ?? true) ? baseSetup.data || [] : [],
    modalOpen,
    setModalOpen,
    form: formOperations.form,
    setData,
    fillForm,
    viewRecord,
    baseSetup,
    formMode: formState,
    clearForm,
    modalTitle,
    isLoading,
    error,
  };
};

/**
 * Legacy compatibility wrapper for existing code
 * @deprecated Use useBaseCrudOperations with EntityConfig instead
 */
export const useBaseCrudOperationsLegacy = <T extends BaseEntity>(props: {
  initialData?: T;
  baseRoute: string;
  autoLoad?: boolean;
  formOperations: {
    fillForm: (data: T) => void;
    resetForm: () => void;
    getFormValues: () => Promise<T | null>;
    form?: unknown;
  };
  title?: string;
  parentId?: string;
  foreignKeyName?: string;
  notificationsHook: () => ReturnType<typeof useNotifications>;
  requestLoaderHook: () => ReturnType<typeof useRequestLoader>;
}): UseBaseCrudOperationsReturn<T> => {
  const config: EntityConfig = {
    entityName: props.title || "Entity",
    apiRoute: props.baseRoute,
    autoLoad: props.autoLoad ?? true,
    parentId: props.parentId,
    foreignKeyField: props.foreignKeyName
  };

  return useBaseCrudOperations({
    config,
    formOperations: props.formOperations,
    initialData: props.initialData,
    notificationsHook: props.notificationsHook,
    requestLoaderHook: props.requestLoaderHook
  });
};

/**
 * Helper function to create entity configuration
 */
export const createEntityConfig = (
  entityName: string,
  apiRoute: string,
  options?: Partial<Omit<EntityConfig, 'entityName' | 'apiRoute'>>
): EntityConfig => ({
  entityName,
  apiRoute,
  autoLoad: true,
  ...options
});

/**
 * Helper function to create form operations for react-hook-form integration
 */
export const createFormOperations = <T extends Record<string, unknown>>(
  form: {
    reset: (data?: Partial<T>) => void;
    getValues: () => T;
    trigger?: () => Promise<boolean>;
  }
): FormOperations<T> => ({
  fillForm: (data: T) => {
    form.reset(data);
  },
  resetForm: () => {
    form.reset();
  },
  getFormValues: async () => {
    try {
      return form.getValues();
    } catch {
      return null;
    }
  },
  validateForm: form.trigger ? () => form.trigger!() : undefined,
  form
});

/**
 * Type guard to check if an entity has required base properties
 */
export const isValidBaseEntity = <T extends Record<string, unknown>>(
  entity: T
): entity is T & BaseEntity => {
  return typeof entity === 'object' && entity !== null;
};





