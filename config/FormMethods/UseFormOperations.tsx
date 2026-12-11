"use client"

import { useForm, FieldValues, DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BaseEntity } from "@/types/base-entity";
import { 
  FormOperations,
  useBaseCrudOperations, 
  createEntityConfig,
  type EntityConfig 
} from "./ModelOperations";

/**
 * Generic form operations hook for any entity type
 * @param defaultValues Default form values
 * @returns FormOperations interface implementation with additional form state
 */
export const useFormOperations = <T extends FieldValues>(
  defaultValues: Partial<T> = {}
): FormOperations<T> & {
  formErrors: Record<string, { message?: string }>;
  isFormValid: boolean;
  isDirty: boolean;
} => {
  const form = useForm<T>({
    defaultValues: defaultValues as DefaultValues<T>,
    mode: "onChange",
  });

  const fillForm = (data: T) => {
    form.reset(data);
  };

  const resetForm = () => {
    form.reset(defaultValues as T);
  };

  const getFormValues = async (): Promise<T | null> => {
    try {
      const isValid = await form.trigger();
      if (!isValid) return null;
      return form.getValues();
    } catch {
      return null;
    }
  };

  const validateForm = async (): Promise<boolean> => {
    return await form.trigger();
  };

  return {
    fillForm,
    resetForm,
    getFormValues,
    validateForm,
    form,
    formErrors: form.formState.errors as Record<string, { message?: string }>,
    isFormValid: form.formState.isValid,
    isDirty: form.formState.isDirty,
  };
};

/**
 * Enhanced form operations hook with Zod validation
 * @param schema Zod validation schema
 * @param defaultValues Default form values
 * @returns FormOperations with validation and form state
 */
export const useValidatedFormOperations = <T extends FieldValues>(
  schema: z.ZodSchema<T>,
  defaultValues: Partial<T> = {}
): FormOperations<T> & {
  formErrors: Record<string, { message?: string }>;
  isFormValid: boolean;
  isDirty: boolean;
} => {
  const form = useForm<T>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema as any) as any,
    defaultValues: defaultValues as DefaultValues<T>,
    mode: "onChange",
  });

  const fillForm = (data: T) => {
    form.reset(data);
  };

  const resetForm = () => {
    form.reset(defaultValues as T);
  };

  const getFormValues = async (): Promise<T | null> => {
    try {
    //   const isValid = await form.trigger();
    // if (!isValid) return null;
      return form.getValues();
    } catch {
      return null;
    }
  };

  const validateForm = async (): Promise<boolean> => {
    return await form.trigger();
  };

  return {
    fillForm,
    resetForm,
    getFormValues,
    validateForm,
    form,
    formErrors: form.formState.errors as Record<string, { message?: string }>,
    isFormValid: form.formState.isValid,
    isDirty: form.formState.isDirty,
  };
};

/**
 * Generic entity operations hook factory
 * Creates a complete CRUD operations hook for any entity
 */
export const createEntityOperations = <T extends BaseEntity & FieldValues>(
  entityName: string,
  apiRoute: string,
  schema?: z.ZodSchema<T>,
  defaultValues: Partial<T> = {}
) => {
  return (initialData?: Partial<T>) => {
    const formData = { ...defaultValues, ...initialData };
    
    // Use validated form operations if schema is provided, otherwise use basic operations
    const formOps = schema 
      ? useValidatedFormOperations(schema, formData)
      : useFormOperations<T>(formData);

    const config: EntityConfig = createEntityConfig(entityName, apiRoute, {
      autoLoad: true,
    });

    const crudOperations = useBaseCrudOperations({
      config,
      formOperations: formOps,
      initialData,
    });

    return {
      ...crudOperations,
      ...formOps,
    };
  };
};

/**
 * Simple entity operations without validation
 * Useful for basic entities that don't need complex validation
 */
export const useSimpleEntityOperations = <T extends BaseEntity & FieldValues>(
  entityName: string,
  apiRoute: string,
  defaultValues: Partial<T> = {}
) => {
  const formOperations = useFormOperations<T>(defaultValues);
  const config = createEntityConfig(entityName, apiRoute);

  const crudOperations = useBaseCrudOperations({
    config,
    formOperations,
    initialData: defaultValues,
  });

  return {
    ...crudOperations,
    ...formOperations,
  };
};

/**
 * Example usage patterns:
 * 
 * 1. Basic form operations:
 *    const formOps = useFormOperations({ name: "", email: "" });
 * 
 * 2. With validation:
 *    const formOps = useValidatedFormOperations(userSchema, { name: "", email: "" });
 * 
 * 3. Complete entity operations:
 *    const useUserOperations = createEntityOperations("User", "users", userSchema);
 *    const userOps = useUserOperations();
 * 
 * 4. Simple entity operations:
 *    const productOps = useSimpleEntityOperations("Product", "products", {
 *      name: "", price: 0
 *    });
 */
