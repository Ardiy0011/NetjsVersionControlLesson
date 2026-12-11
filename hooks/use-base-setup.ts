/**
 * Base setup hook that provides common functionality for form operations and data management
 * This replaces the useBaseSetup functionality from the external library
 */

import { useState, useCallback, useEffect } from 'react';
import { BaseEntity } from '@/types/base-entity';

interface NotificationHooks {
  success: (message: string) => void;
  error: (message: string) => void;
  warning: (message: string) => void;
  info: (message: string) => void;
}

interface RequestLoader {
  showRequestLoader: (message?: string) => string | number;
  hideRequestLoader: (toastId?: string | number) => void;
}

interface UseBaseSetupReturn<T extends BaseEntity> {
  data: T[];
  isLoading: boolean;
  error: string | null;
  selectedItem: T | null;
  isEditing: boolean;
  
  // Legacy interface methods to match the original external library
  addHandler: (
    formData: Partial<T>,
    beforeSave?: (entity: T) => void,
    afterSave?: () => void
  ) => Promise<void>;
  
  updateHandler: (
    formData: Partial<T>,
    beforeUpdate?: (entity: T) => void,
    afterUpdate?: () => void
  ) => Promise<void>;
  
  deleteHandler: (
    entity: T,
    beforeDelete?: (entity: T) => void,
    afterDelete?: () => void
  ) => Promise<void>;
  
  // Modern interface methods
  setData: (data: T[]) => void;
  setSelectedItem: (item: T | null) => void;
  setIsEditing: (editing: boolean) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Form helpers
  handleEdit: (item: T) => void;
  handleAdd: () => void;
  handleCancel: () => void;
  loadData: () => Promise<void>;
}

export function useBaseSetup<T extends BaseEntity>(
  apiRoute: string,
  currentData?: T,
  autoLoad?: boolean,
  notifications?: NotificationHooks,
  requestLoader?: RequestLoader,
  resetForm?: () => void,
  basePath?: string
): UseBaseSetupReturn<T> {
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<T | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const baseUrl = basePath || '/api';

  // Load data from API
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await fetch(`${baseUrl}/${apiRoute}`);
      if (!response.ok) {
        throw new Error(`Failed to load data: ${response.statusText}`);
      }
      
      const result = await response.json();
      setData(Array.isArray(result) ? result : result.data || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load data';
      setError(errorMessage);
      notifications?.error?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [apiRoute, baseUrl]); // Remove notifications from dependencies to prevent infinite loop

  // Auto-load data if enabled
  useEffect(() => {
    if (autoLoad) {
      loadData();
    }
  }, [autoLoad, loadData]);

  const addHandler = useCallback(async (
    formData: Partial<T>,
    beforeSave?: (entity: T) => void,
    afterSave?: () => void
  ) => {
    const loaderId = requestLoader?.showRequestLoader?.('Saving...');
    
    try {
      setIsLoading(true);
      setError(null);
      
      const entity = { ...formData } as T;
      
      // Call beforeSave callback if provided
      if (beforeSave) {
        beforeSave(entity);
      }
      
      const response = await fetch(`${baseUrl}/${apiRoute}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(entity),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to save: ${response.statusText}`);
      }
      
      const responseData = await response.json();
      console.log('Add response:', responseData);
      
      // Handle different response formats
      let savedEntity;
      if (responseData.success && responseData.data) {
        // If the API returns a wrapper with success/data
        savedEntity = Array.isArray(responseData.data) ? responseData.data[0] : responseData.data;
      } else {
        // If the API returns the entity directly
        savedEntity = responseData;
      }
      
      console.log('Saved entity:', savedEntity);
      setData(prev => [...prev, savedEntity]);
      
      // Call afterSave callback if provided
      if (afterSave) {
        afterSave();
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Save failed';
      setError(errorMessage);
      notifications?.error?.(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
      if (loaderId) {
        requestLoader?.hideRequestLoader?.(loaderId);
      }
    }
  }, [apiRoute, baseUrl, notifications, requestLoader]);

  const updateHandler = useCallback(async (
    formData: Partial<T>,
    beforeUpdate?: (entity: T) => void,
    afterUpdate?: () => void
  ) => {
    const loaderId = requestLoader?.showRequestLoader?.('Updating...');
    
    try {
      setIsLoading(true);
      setError(null);
      
      const entity = { ...formData } as T;
      
      // Call beforeUpdate callback if provided
      if (beforeUpdate) {
        beforeUpdate(entity);
      }
      
      const response = await fetch(`${baseUrl}/${apiRoute}/${entity.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(entity),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to update: ${response.statusText}`);
      }
      
      const responseData = await response.json();
      console.log('Update response:', responseData);
      
      // Handle different response formats
      let updatedEntity;
      if (responseData.success && responseData.data) {
        // If the API returns a wrapper with success/data
        updatedEntity = responseData.data;
      } else {
        // If the API returns the entity directly
        updatedEntity = responseData;
      }
      
      console.log('Updated entity:', updatedEntity);
      setData(prev => prev.map(item => 
        item.id === updatedEntity.id ? updatedEntity : item
      ));
      
      // Call afterUpdate callback if provided
      if (afterUpdate) {
        afterUpdate();
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Update failed';
      setError(errorMessage);
      notifications?.error?.(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
      if (loaderId) {
        requestLoader?.hideRequestLoader?.(loaderId);
      }
    }
  }, [apiRoute, baseUrl, notifications, requestLoader]);

  const deleteHandler = useCallback(async (
    entity: T,
    beforeDelete?: (entity: T) => void,
    afterDelete?: () => void
  ) => {
    const loaderId = requestLoader?.showRequestLoader?.('Deleting...');
    
    try {
      setIsLoading(true);
      setError(null);
      
      // Call beforeDelete callback if provided
      if (beforeDelete) {
        beforeDelete(entity);
      }
      
      const response = await fetch(`${baseUrl}/${apiRoute}/${entity.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to delete: ${response.statusText}`);
      }
      
      setData(prev => prev.filter(item => item.id !== entity.id));
      
      if (selectedItem?.id === entity.id) {
        setSelectedItem(null);
        setIsEditing(false);
      }
      
      // Call afterDelete callback if provided
      if (afterDelete) {
        afterDelete();
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Delete failed';
      setError(errorMessage);
      notifications?.error?.(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
      if (loaderId) {
        requestLoader?.hideRequestLoader?.(loaderId);
      }
    }
  }, [apiRoute, baseUrl, notifications, requestLoader, selectedItem]);

  const handleEdit = useCallback((item: T) => {
    setSelectedItem(item);
    setIsEditing(true);
  }, []);

  const handleAdd = useCallback(() => {
    setSelectedItem(null);
    setIsEditing(true);
  }, []);

  const handleCancel = useCallback(() => {
    setSelectedItem(null);
    setIsEditing(false);
    setError(null);
    resetForm?.();
  }, [resetForm]);

  return {
    data,
    isLoading,
    error,
    selectedItem,
    isEditing,
    
    // Legacy interface methods
    addHandler,
    updateHandler,
    deleteHandler,
    
    // Modern interface methods
    setData,
    setSelectedItem,
    setIsEditing,
    setIsLoading,
    setError,
    
    // Form helpers
    handleEdit,
    handleAdd,
    handleCancel,
    loadData,
  };
}
