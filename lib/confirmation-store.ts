"use client";

import { atom } from "jotai";

export type AlertTone = "info" | "success" | "warning" | "alert";

export interface ConfirmationState {
  isOpen: boolean;
  /** "confirm" = two buttons + action; "alert" = a single acknowledge button. */
  mode?: "confirm" | "alert";
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void | Promise<void>;
  variant?: "default" | "destructive";
  /** Drives the icon + accent colour of the Siba popup. */
  tone?: AlertTone;
}

// Global confirmation dialog state
export const confirmationDialogAtom = atom<ConfirmationState>({
  isOpen: false,
  message: "",
  onConfirm: () => {},
});

// Action to show confirmation dialog
export const showConfirmationAtom = atom(
  null,
  (get, set, params: Omit<ConfirmationState, "isOpen">) => {
    set(confirmationDialogAtom, {
      ...params,
      isOpen: true,
    });
  }
);

// Action to show a single-button alert (same Siba popup, no destructive action)
export const showAlertAtom = atom(
  null,
  (
    get,
    set,
    params: { title?: string; message: string; tone?: AlertTone; confirmText?: string }
  ) => {
    set(confirmationDialogAtom, {
      mode: "alert",
      title: params.title ?? "Heads up",
      message: params.message,
      tone: params.tone ?? "info",
      confirmText: params.confirmText ?? "Got it",
      onConfirm: () => {},
      isOpen: true,
    });
  }
);

// Action to hide confirmation dialog
export const hideConfirmationAtom = atom(null, (get, set) => {
  set(confirmationDialogAtom, (prev) => ({
    ...prev,
    isOpen: false,
  }));
});
