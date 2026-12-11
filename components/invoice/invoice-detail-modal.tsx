"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { 
  Download,
  Loader2,
  FileText,
  Building,
  Calendar
} from "lucide-react";
import { useInvoice, useDownloadInvoice } from "@/services/invoice.service";
import {
  invoiceStatusLabel,
  invoiceStatusTone,
  paymentMethodLabel,
} from "@/lib/invoice-status";
import { formatDate, formatCurrency } from "@/utils/formatters";

interface InvoiceDetailModalProps {
  invoiceId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export function InvoiceDetailModal({ invoiceId, isOpen, onClose }: InvoiceDetailModalProps) {
  const { invoice, isLoading } = useInvoice(invoiceId || '');
  const { downloadInvoice } = useDownloadInvoice();
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsDownloading(false);
    }
  }, [isOpen]);
  
  const handleDownload = async () => {
    if (!invoice?.id) return;
    
    setIsDownloading(true);
    try {
      await downloadInvoice(invoice.id);
    } finally {
      setIsDownloading(false);
    }
  };
  
  // Status tone/label and the payment-method name all come from
  // lib/invoice-status — this screen and the invoices table used to keep their
  // own copies of the same mapping, which is how a wrong enum went unnoticed.

  // Get subscription period label based on number of months
  const getSubscriptionPeriodLabel = (periodMonths: number) => {
    switch (periodMonths) {
      case 1:
        return "Monthly (1 month)";
      case 3:
        return "Quarterly (3 months)";
      case 6:
        return "Semi-annual (6 months)";
      case 12:
        return "Annual (12 months)";
      default:
        return `${periodMonths} month${periodMonths !== 1 ? 's' : ''}`;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" /> 
            Invoice Details
          </DialogTitle>
          <DialogDescription>
            Complete information about your invoice
          </DialogDescription>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : invoice ? (
          <div className="space-y-6">
            {/* Invoice Header */}
            <div className="flex flex-col md:flex-row justify-between gap-6">
              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Invoice Number</div>
                <div className="text-xl font-semibold">{invoice.invoiceNumber}</div>
              </div>
              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Status</div>
                <Badge className={invoiceStatusTone(invoice)}>
                  {invoiceStatusLabel(invoice)}
                </Badge>
              </div>
            </div>
            
            {/* Invoice Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">Date Information</span>
                </div>
                <div className="grid grid-cols-2 gap-4 pl-6">
                  <div>
                    <div className="text-sm text-muted-foreground">Created Date</div>
                    <div>{formatDate(invoice.createdDate)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Due Date</div>
                    <div>{formatDate(invoice.dueDate)}</div>
                  </div>
                  {invoice.paymentDate && (
                    <div>
                      <div className="text-sm text-muted-foreground">Payment Date</div>
                      <div>{formatDate(invoice.paymentDate)}</div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">Organization & Subscription</span>
                </div>
                <div className="pl-6">
                  <div className="text-sm text-muted-foreground">Billed To</div>
                  <div className="font-medium">{invoice.organizationName}</div>
                  
                  <div className="mt-3">
                    <div className="text-sm text-muted-foreground">Subscription Plan</div>
                    <div className="font-medium">{invoice.subscriptionPlanName}</div>
                  </div>
                  
                  <div className="mt-2">
                    <div className="text-sm text-muted-foreground">Billing Cycle</div>
                    <div>{getSubscriptionPeriodLabel(invoice.subscriptionPeriod)}</div>
                  </div>
                  
                  <div className="mt-2">
                    <div className="text-sm text-muted-foreground">Payment Method</div>
                    <div>{paymentMethodLabel(invoice.paymentMethodType)}</div>
                  </div>
                </div>
              </div>
            </div>
            
            <Separator />
            
            {/* Invoice Items */}
            <div className="space-y-3">
              <h3 className="text-lg font-medium">Subscription Details</h3>
              <div className="py-4 text-center text-muted-foreground border rounded-md">
                <p>Subscription: {invoice.subscriptionPlanName}</p>
                {invoice.invoiceType === 3 && (
                  <p className="mt-1">Subscription Invoice</p>
                )}
              </div>
              
              {/* Total Section */}
              <div className="flex justify-end mt-4">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Amount:</span>
                    <span>{formatCurrency(invoice.amount, invoice.currency || 'GHS')}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-medium">
                    <span>Total:</span>
                    <span>{formatCurrency(invoice.amount, invoice.currency || 'GHS')}</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Payment Instructions */}
            {invoice.paymentInstructions && (
              <>
                <Separator />
                <div className="space-y-2">
                  <h3 className="text-lg font-medium">Payment Instructions</h3>
                  <p className="text-muted-foreground">{invoice.paymentInstructions}</p>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="py-12 text-center">
            <p>Invoice not found or has been deleted.</p>
          </div>
        )}
        
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {invoice && (
            <Button 
              onClick={handleDownload} 
              disabled={isDownloading || isLoading}
            >
              {isDownloading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}