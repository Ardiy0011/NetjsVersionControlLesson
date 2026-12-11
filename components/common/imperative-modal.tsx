"use client"

import React, { forwardRef, useImperativeHandle, ReactNode } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface BaseModalProps {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: ReactNode;
  className?: string;
  showCloseButton?: boolean;
}

export interface BaseModalHandle {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
}

export const ImperativeModal = forwardRef<BaseModalHandle, BaseModalProps>(
  ({ title, open, onOpenChange, children, className = "" }, ref) => {
    // Expose imperative methods
    useImperativeHandle(ref, () => ({
      open: () => onOpenChange(true),
      close: () => onOpenChange(false),
      isOpen: () => open
    }), [onOpenChange, open]);

    return (
      <Dialog open={open} onOpenChange={onOpenChange} modal={true}>
        <DialogContent className={`max-w-4xl max-h-[90vh] flex flex-col ${className}`}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          {children}
        </DialogContent>
      </Dialog>
    );
  }
);

ImperativeModal.displayName = "ImperativeModal";
