
export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
  VIEWER = 'VIEWER'
}

export interface User {
  id: string;
  username: string;
  password?: string; // In real app, hash this.
  role: UserRole;
  fullName: string;
}

export interface CompanyInfo {
  name: string;
  orgNumber: string;
  address: string;
  zip: string;
  city: string;
  email: string;
  phone: string;
  bankAccount: string; // Bankgiro/Plusgiro
  vatNumber: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  unit: string; // st, kg, h
  costPrice: number;
  sellPrice: number;
  quantity: number;
  minQuantity: number;
  status: 'active' | 'broken' | 'service';
  type: 'material' | 'machine';
}

export interface InvoiceLine {
  id: string;
  itemId?: string; // Links to inventory
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number; // 0, 6, 12, 25
  discount: number; // percentage
  shipping?: number; // Shipping cost for this line
}

export type PaymentMethod = 'BANK_TRANSFER' | 'CASH_PAID_NOW' | 'CASH_PAID_LATER' | 'SWISH' | 'SWISH_PAID_LATER';

export interface Invoice {
  id: string; // Changed to string for INV-00001 format
  ocrNumber?: string; // Payment reference number
  date: string;
  dueDate: string;
  clientName: string;
  clientAddress: string;
  clientZip: string;
  clientCity: string;
  clientPhone?: string;
  clientEmail?: string;
  items: InvoiceLine[];
  shippingCost: number; // Kept for backward compatibility/sum
  totalNet: number;
  totalVat: number;
  totalGross: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  currency: string;
  paymentMethod?: PaymentMethod;
}

export interface PurchaseOrderLine {
  id: string;
  inventoryId?: string; // Links to inventory
  description: string;
  quantity: number;
  unitCost: number;
  vatRate: number;
}

export interface PurchaseOrder {
  id: string; // Changed to string for PO-00001 format
  date: string;
  supplierName: string;
  supplierAddress?: string;
  supplierContact?: string;
  items: PurchaseOrderLine[];
  totalNet: number;
  totalVat: number;
  totalGross: number;
  status: 'ordered' | 'received';
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  vatAmount: number;
  receiptImage?: string; // placeholder URL
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: 'DELETE_INVOICE' | 'DELETE_PO' | 'DELETE_EXPENSE';
  user: string;
  reason: string;
  dataSnapshot: any; // The deleted object
}

export type Language = 'en' | 'sv' | 'ar';
export type Theme = 'light' | 'dark' | 'system';

export interface AppState {
  users: User[];
  currentUser: User | null;
  company: CompanyInfo;
  inventory: InventoryItem[];
  invoices: Invoice[];
  purchaseOrders: PurchaseOrder[];
  expenses: Expense[];
  auditLog: AuditLogEntry[];
  settings: {
    language: Language;
    theme: Theme;
    warningsEnabled: boolean;
    testMode: boolean;
  };
  sequenceCounters: {
    invoice: number;
    purchaseOrder: number;
  };
}
