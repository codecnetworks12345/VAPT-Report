export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface PurchaseOrder {
  id: string;
  number: string;
  clientId: string;
  projectIds: string[];
  amount: number;
  currency: Currency;
  receivedAt: string;
  validUntil?: string;
  status: 'active' | 'consumed' | 'expired';
  attachmentId?: string;
}

export type InvoiceStatus =
  | 'draft'
  | 'pending_approval'
  | 'sent'
  | 'partially_paid'
  | 'paid'
  | 'overdue'
  | 'cancelled';

export interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  gstPercent: number;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  projectId?: string;
  poId?: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  lines: InvoiceLine[];
  subtotal: number;
  gstTotal: number;
  total: number;
  currency: Currency;
  notes?: string;
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  amount: number;
  receivedOn: string;
  method: 'bank_transfer' | 'cheque' | 'upi' | 'card' | 'other';
  reference?: string;
}

export interface AmcRecord {
  id: string;
  clientId: string;
  startDate: string;
  endDate: string;
  amount: number;
  currency: Currency;
  status: 'active' | 'expiring' | 'expired' | 'renewed';
  renewalReminderSent: boolean;
}
