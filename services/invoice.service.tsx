"use client";

import { useEffect, useState } from "react";
import { HttpClient } from "@/lib/http-client";
import { Invoice } from "@/types/invoice";
import { useNotifications } from "@/config/hooks/notification.hooks";
import { http, storage } from "@sibaui/core";
import { UserOrganization } from "@/types/organization";
import { SUB as SUB_PROXY } from "@/services/service";

// Create a new instance of HttpClient
const httpClient = new HttpClient();

// Get all invoices for the current organization
export const useOrganizationInvoices = () => {
  const notifications = useNotifications();
  // Read the org id on the client only — `storage` touches `window`, which is
  // undefined during SSR (this hook renders on the server first).
  const [orgId, setOrgId] = useState<string | undefined>(undefined);
  // `orgId === undefined` alone cannot say WHY there is no id: not read yet, or
  // read and there simply isn't one. Treating both as "still loading" left the
  // table skeleton pulsing forever for anyone without an `ouid` in session.
  const [orgResolved, setOrgResolved] = useState(false);
  useEffect(() => {
    const orgData = storage.getJsonSession('ouid') as UserOrganization | null;
    setOrgId(orgData?.organizationId);
    setOrgResolved(true);
  }, []);

  const { data, isLoading, mutate } = http.useGet<Invoice[]>(
    orgId
      ? `${SUB_PROXY}api/invoices/by/organization/${orgId}`
      : '',
    notifications
  );

  return {
    invoices: data || [],
    // Stay in the loading state until the client-only org id has been LOOKED UP,
    // so the page shows its skeleton instead of a flash of "no invoices" — but
    // stop once the lookup is done, even if it found nothing. With no org there
    // is nothing to fetch, and the empty state is the correct answer.
    isLoading: !orgResolved || isLoading,
    isError: false,
    mutate
  };
};

// Get invoices for a specific user
export const useUserInvoices = (userId: string) => {
  const notifications = useNotifications();
  
  const { data, isLoading, mutate } = http.useGet<Invoice[]>(
    userId 
      ? `${SUB_PROXY}api/invoices/by/user/${userId}`
      : '',
    notifications
  );

  return {
    invoices: data || [],
    isLoading,
    isError: false,
    mutate
  };
};

// Get a specific invoice by ID
export const useInvoice = (invoiceId: string) => {
  const notifications = useNotifications();
  
  const { data, isLoading, mutate } = http.useGet<Invoice>(
    invoiceId 
      ? `${SUB_PROXY}api/invoices/${invoiceId}`
      : '',
    notifications
  );

  return {
    invoice: data,
    isLoading,
    isError: false,
    mutate
  };
};

// Update invoice status
export const useUpdateInvoiceStatus = () => {
  const notifications = useNotifications();
  
  const { trigger, isLoading } = http.usePost(
    `${SUB_PROXY}api/invoices/status`,
    notifications
  );
  
  return {
    updateStatus: trigger,
    isLoading,
    isError: false
  };
};

// Download invoice PDF
export const useDownloadInvoice = () => {
  const notifications = useNotifications();
  
  const downloadInvoice = async (invoiceId: string) => {
    try {
      const response = await httpClient.get(
        `${SUB_PROXY}api/invoices/${invoiceId}/download`,
        { responseType: 'blob' }
      );
      
      // Create a download link
      const blob = new Blob([response.data as BlobPart]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${invoiceId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      notifications.success('Invoice downloaded successfully');
      return true;
    } catch (_error) {
      notifications.error('Failed to download invoice');
      return false;
    }
  };
  
  return { downloadInvoice };
};