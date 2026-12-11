
"use client";

import { toast } from "sonner";
import { useAtom } from "jotai";
import { showConfirmationAtom, showAlertAtom, type AlertTone } from "@/lib/confirmation-store";

export const useNotifications = () => {
  const [, showConfirmation] = useAtom(showConfirmationAtom);
  const [, showAlert] = useAtom(showAlertAtom);

  return {
    confirm: (message: string, onOk: () => void, options?: {
      title?: string;
      confirmText?: string;
      cancelText?: string;
      variant?: "default" | "destructive";
    }) => {
      showConfirmation({
        title: options?.title || "Confirm Action",
        message,
        confirmText: options?.confirmText || "Confirm",
        cancelText: options?.cancelText || "Cancel",
        variant: options?.variant || "default",
        onConfirm: onOk,
      });
    },
    // A first-class Siba popup alert (single acknowledge button).
    alert: (message: string, options?: { title?: string; tone?: AlertTone }) => {
      showAlert({ message, title: options?.title, tone: options?.tone });
    },
    // Alerts that demand attention (error / warning) are Siba popups, not toasts.
    error: (message: string) => {
      showAlert({ message, title: "Something went wrong", tone: "alert" });
    },
    warning: (message: string) => {
      showAlert({ message, title: "Please check", tone: "warning" });
    },
    // Transient, non-blocking confirmations stay as toasts.
    success: (message: string) => {
      toast.success(message, {
        duration: 4000,
      });
    },
    info: (message: string) => {
      toast.info(message, {
        duration: 4000,
      });
    },
    // Rich toast notifications with actions
    promise: <T,>(
      promise: Promise<T>,
      messages: {
        loading: string;
        success: string | ((data: T) => string);
        error: string | ((error: Error) => string);
      }
    ) => {
      return toast.promise(promise, messages);
    },
    action: (message: string, actionLabel: string, action: () => void) => {
      toast(message, {
        action: {
          label: actionLabel,
          onClick: action,
        },
      });
    },
  };
};

export const useRequestLoader = () => {
  let loadingToastId: string | number | undefined;

  return {
    showRequestLoader: (message: string = "Loading...") => {
      loadingToastId = toast.loading(message);
      return loadingToastId;
    },
    hideRequestLoader: (toastId?: string | number) => {
      if (toastId) {
        toast.dismiss(toastId);
      } else if (loadingToastId) {
        toast.dismiss(loadingToastId);
        loadingToastId = undefined;
      }
    },
    updateRequestLoader: (toastId: string | number, message: string) => {
      toast.loading(message, { id: toastId });
    },
  };
};