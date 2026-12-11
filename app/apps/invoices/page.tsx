"use client";

import { useState } from "react";
import { PaymentModal } from "@/components/payment-modal";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/skeletons";
import { Badge } from "@/components/ui/badge";
import { 
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Filter,
  RefreshCw,
  Search
} from "lucide-react";
import { BillingOverview } from "@/components/billing-overview";
import { useOrganizationInvoices, useDownloadInvoice } from "@/services/invoice.service";
import {
  INVOICE_FILTERS,
  invoiceStatusLabel,
  invoiceStatusTone,
  invoiceTypeLabel,
  isInvoicePayable,
  isRenewalInvoice,
} from "@/lib/invoice-status";
import { formatDate, formatCurrency } from "@/utils/formatters";
import { InvoiceDetailModal } from "@/components/invoice/invoice-detail-modal";

export default function InvoicesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showInvoiceDetails, setShowInvoiceDetails] = useState(false);
  const [currentInvoiceId, setCurrentInvoiceId] = useState<string | null>(null);
  const [payInvoice, setPayInvoice] = useState<{ id: string; amount: number; plan?: string } | null>(null);
  const { invoices, isLoading, mutate } = useOrganizationInvoices();
  const { downloadInvoice } = useDownloadInvoice();
  
  // Filtering logic
  const filteredInvoices = invoices?.filter(invoice => {
    // Status filtering — the predicate for each option lives with the option, in
    // INVOICE_FILTERS, so the list above the table and the matching below it
    // cannot describe different sets. "Overdue" is derived from the due date,
    // not a stored status.
    const filter = INVOICE_FILTERS.find(f => f.value === statusFilter);
    const statusMatch = filter ? filter.match(invoice) : true;

    // Search filtering
    const searchMatch = searchQuery === "" ||
      invoice.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.subscriptionPlanName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.organizationName.toLowerCase().includes(searchQuery.toLowerCase());
    
    return statusMatch && searchMatch;
  });
  
  // Handle view invoice details
  const handleViewDetails = (invoiceId: string) => {
    setCurrentInvoiceId(invoiceId);
    setShowInvoiceDetails(true);
  };
  
  // Handle download invoice
  const handleDownload = async (invoiceId: string) => {
    await downloadInvoice(invoiceId);
  };
  
  // Status label and tone come from lib/invoice-status — see the note there on
  // why they are not spelled out per screen any more.

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Billing</h1>
        <p className="text-muted-foreground">
          Your billing history and invoices for app subscriptions and services.
        </p>
      </div>

      {/* Billing header — gradient current-subscriptions card (with the
          auto-renew switches), the next payment, and the payment-info bar. */}
      <BillingOverview
        invoices={invoices}
        onPay={(p) => setPayInvoice(p)}
        onInvoicesChanged={() => mutate()}
      />

      {/* Filter and search controls */}
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search invoices..."
              className="pl-9 w-[250px]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Status:</span>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              {INVOICE_FILTERS.map(f => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => mutate()} size="icon">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Invoices table */}
      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>
            Your organization&apos;s billing history
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <TableSkeleton rows={6} cols={6} />
          ) : filteredInvoices && filteredInvoices.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Subscription Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-medium">
                        {invoice.invoiceNumber}
                      </TableCell>
                      <TableCell>{formatDate(invoice.createdDate)}</TableCell>
                      <TableCell>{formatCurrency(invoice.amount, invoice.currency || 'GHS')}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{invoice.subscriptionPlanName || '-'}</span>
                          {/* What the bill is FOR. Without it a renewal row is
                              indistinguishable from the row the customer paid
                              when they first signed up. */}
                          {invoiceTypeLabel(invoice) && (
                            <span className="text-ink-muted bg-surface-high rounded-md px-1.5 py-0.5 text-[10px] font-medium">
                              {invoiceTypeLabel(invoice)}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={invoiceStatusTone(invoice)}>
                          {invoiceStatusLabel(invoice)}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                      <TableCell className="text-right space-x-1">
                        {/* A failed automated charge is payable too — that is
                            exactly the case needing a manual retry. */}
                        {isInvoicePayable(invoice) && (
                          <Button
                            size="sm"
                            className="btn-siba-primary h-8 border-0"
                            onClick={() =>
                              setPayInvoice({
                                id: invoice.id as string,
                                amount: invoice.amount,
                                plan: invoice.subscriptionPlanName,
                              })
                            }
                          >
                            {isRenewalInvoice(invoice) ? "Renew" : "Pay"}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleViewDetails(invoice.id as string)}
                          title="View details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDownload(invoice.id as string)}
                          title="Download invoice"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              {/* The one whimsical touch — a slow-pulsing sparkle over the
                  quiet inbox. Tiny on purpose. */}
              <span className="animate-signal-pulse mb-3 text-2xl" aria-hidden>
                ✨
              </span>
              <p className="text-xl font-semibold text-muted-foreground mb-2">
                {searchQuery || statusFilter !== "all" ? "No invoices found" : "All quiet in here"}
              </p>
              <p className="text-muted-foreground mb-6">
                {searchQuery || statusFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Nothing owed, nothing pending — your invoices will land here."}
              </p>
              {(searchQuery || statusFilter !== "all") && (
                <Button 
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </CardContent>
        {filteredInvoices && filteredInvoices.length > 0 && (
          <CardFooter className="flex justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {filteredInvoices.length} of {invoices?.length} invoices
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled>
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled>
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>

      {/* Invoice detail modal */}
      <InvoiceDetailModal
        invoiceId={currentInvoiceId}
        isOpen={showInvoiceDetails}
        onClose={() => setShowInvoiceDetails(false)}
      />

      {payInvoice && (
        <PaymentModal
          invoiceId={payInvoice.id}
          amount={payInvoice.amount}
          plan={payInvoice.plan}
          onClose={() => setPayInvoice(null)}
          onConfirmed={() => mutate()}
        />
      )}
    </div>
  );
}