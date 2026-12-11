/**
 * HTTP utility that provides a simple interface for making HTTP requests and React hooks
 * This replaces the http functionality from the external library
 */

import { useState, useEffect, useCallback, useRef } from 'react';

interface HttpConfig {
  baseURL?: string;
  headers?: Record<string, string>;
  timeout?: number;
}

interface HttpResponse<T = unknown> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
}

interface NotificationHooks {
  setLoading?: (loading: boolean) => void;
  setError?: (error: string | null) => void;
  setSuccess?: (message: string | null) => void;
  error?: (message: string) => void;
  success?: (message: string) => void;
  warning?: (message: string) => void;
  info?: (message: string) => void;
}

interface UseHttpResult<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

class HttpClient {
  private config: HttpConfig;

  constructor(config: HttpConfig = {}) {
    this.config = {
      baseURL: '',
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
      ...config,
    };
  }

  private async request<T>(
    method: string,
    url: string,
    data?: unknown,
    customHeaders?: Record<string, string>
  ): Promise<HttpResponse<T>> {
    // Callers pass a COMPLETE url — either absolute, or a root-relative proxy
    // path from services/service.ts (already carrying the basePath). Prepending
    // baseURL to those built nonsense like "/api/sibaapps/api/proxy/sub/…";
    // baseURL now only completes a bare relative path.
    const isComplete = /^(https?:)?\/\//i.test(url) || url.startsWith("/");
    const fullUrl =
      this.config.baseURL && !isComplete ? `${this.config.baseURL}${url}` : url;
    const headers = { ...this.config.headers, ...customHeaders };

    const requestConfig: RequestInit = {
      method,
      headers,
    };

    if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      requestConfig.body = JSON.stringify(data);
    }

    try {
      const response = await fetch(fullUrl, requestConfig);
      const responseData = await response.json();

      return {
        data: responseData,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
      };
    } catch (error) {
      throw new Error(`HTTP request failed: ${error}`);
    }
  }

  async get<T>(url: string, headers?: Record<string, string>): Promise<HttpResponse<T>> {
    return this.request<T>('GET', url, undefined, headers);
  }

  async post<T>(url: string, data?: unknown, headers?: Record<string, string>): Promise<HttpResponse<T>> {
    return this.request<T>('POST', url, data, headers);
  }

  async put<T>(url: string, data?: unknown, headers?: Record<string, string>): Promise<HttpResponse<T>> {
    return this.request<T>('PUT', url, data, headers);
  }

  async patch<T>(url: string, data?: unknown, headers?: Record<string, string>): Promise<HttpResponse<T>> {
    return this.request<T>('PATCH', url, data, headers);
  }

  async delete<T>(url: string, headers?: Record<string, string>): Promise<HttpResponse<T>> {
    return this.request<T>('DELETE', url, undefined, headers);
  }
}

// Create a default instance
export const httpClient = new HttpClient({
  // Relative-path fallback only — callers pass absolute proxy URLs built in
  // services/service.ts, which `request()` leaves untouched.
  baseURL: '/api',
});

// React hooks for HTTP requests
export function useGet<T>(url: string, notificationHooks?: unknown): UseHttpResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Store notification hooks in a ref to avoid dependency issues
  const notificationRef = useRef(notificationHooks);
  notificationRef.current = notificationHooks;

  const fetchData = useCallback(async () => {
    // Callers disable a query by passing "" (`id ? \`…/${id}\` : ""`). Without
    // this guard that idiom still fired a request at the app's own origin,
    // which 404s and raises a spurious error toast. An empty url means "nothing
    // to fetch yet", so settle out of the loading state and wait.
    if (!url) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await httpClient.get<T>(url);
      setData(response.data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch data';
      setError(errorMessage);
      
      // Try to call error notification if available
      const hooks = notificationRef.current;
      if (hooks && typeof hooks === 'object' && 'error' in hooks) {
        const typedHooks = hooks as { error: (msg: string) => void };
        typedHooks.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [url]); // Remove notificationHooks from dependencies

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
  };
}

export function useDelayedGet<T>(url: string, notificationHooks?: unknown, delay: number = 300): UseHttpResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store notification hooks in a ref to avoid dependency issues
  const notificationRef = useRef(notificationHooks);
  notificationRef.current = notificationHooks;

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Add delay for debouncing
      await new Promise(resolve => setTimeout(resolve, delay));
      
      const response = await httpClient.get<T>(url);
      setData(response.data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch data';
      setError(errorMessage);
      
      // Try to call error notification if available
      const hooks = notificationRef.current;
      if (hooks && typeof hooks === 'object' && 'error' in hooks) {
        const typedHooks = hooks as { error: (msg: string) => void };
        typedHooks.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [url, delay]); // Remove notificationHooks from dependencies

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
  };
}

export function usePost<T>(url: string, notificationHooks?: unknown): UseHttpResult<T> & { mutate: (data: unknown) => Promise<void> } {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store notification hooks in a ref to avoid dependency issues
  const notificationRef = useRef(notificationHooks);
  notificationRef.current = notificationHooks;

  const mutate = useCallback(async (postData: unknown) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await httpClient.post<T>(url, postData);
      setData(response.data);
      
      // Try to call success notification if available
      const hooks = notificationRef.current;
      if (hooks && typeof hooks === 'object' && 'success' in hooks) {
        const typedHooks = hooks as { success: (msg: string) => void };
        typedHooks.success('Data saved successfully');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save data';
      setError(errorMessage);
      
      // Try to call error notification if available
      const hooks = notificationRef.current;
      if (hooks && typeof hooks === 'object' && 'error' in hooks) {
        const typedHooks = hooks as { error: (msg: string) => void };
        typedHooks.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [url]); // Remove notificationHooks from dependencies

  return {
    data,
    isLoading,
    error,
    refetch: () => {},
    mutate,
  };
}

export function usePut<T>(url: string, notificationHooks?: unknown): UseHttpResult<T> & { mutate: (data: unknown) => Promise<void> } {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store notification hooks in a ref to avoid dependency issues
  const notificationRef = useRef(notificationHooks);
  notificationRef.current = notificationHooks;

  const mutate = useCallback(async (putData: unknown) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await httpClient.put<T>(url, putData);
      setData(response.data);
      
      // Try to call success notification if available
      const hooks = notificationRef.current;
      if (hooks && typeof hooks === 'object' && 'success' in hooks) {
        const typedHooks = hooks as { success: (msg: string) => void };
        typedHooks.success('Data updated successfully');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update data';
      setError(errorMessage);
      
      // Try to call error notification if available
      const hooks = notificationRef.current;
      if (hooks && typeof hooks === 'object' && 'error' in hooks) {
        const typedHooks = hooks as { error: (msg: string) => void };
        typedHooks.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [url]); // Remove notificationHooks from dependencies

  return {
    data,
    isLoading,
    error,
    refetch: () => {},
    mutate,
  };
}

export function useDelete<T>(url: string, notificationHooks?: unknown): UseHttpResult<T> & { mutate: () => Promise<void> } {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store notification hooks in a ref to avoid dependency issues
  const notificationRef = useRef(notificationHooks);
  notificationRef.current = notificationHooks;

  const mutate = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await httpClient.delete<T>(url);
      setData(response.data);
      
      // Try to call success notification if available
      const hooks = notificationRef.current;
      if (hooks && typeof hooks === 'object' && 'success' in hooks) {
        const typedHooks = hooks as { success: (msg: string) => void };
        typedHooks.success('Data deleted successfully');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete data';
      setError(errorMessage);
      
      // Try to call error notification if available
      const hooks = notificationRef.current;
      if (hooks && typeof hooks === 'object' && 'error' in hooks) {
        const typedHooks = hooks as { error: (msg: string) => void };
        typedHooks.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [url]); // Remove notificationHooks from dependencies

  return {
    data,
    isLoading,
    error,
    refetch: () => {},
    mutate,
  };
}

// Create an object that mimics the original external library http interface
export const http = {
  ...httpClient,
  useGet,
  useDelayedGet,
  usePost,
  usePut,
  useDelete,
};

// Export the class for custom instances
export { HttpClient };
export type { HttpResponse, HttpConfig, UseHttpResult, NotificationHooks };
