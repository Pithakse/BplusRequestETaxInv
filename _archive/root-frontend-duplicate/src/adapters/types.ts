import { BuyerData, ShortInvoiceData, InvoiceRequest } from '@/types/invoice';

// ============================================
// Data Types for Adapters
// TypeScript Convention: camelCase throughout
// ============================================

// User and Role types - camelCase
export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
}

export interface UserRole {
  userId: string;
  role: 'admin' | 'store_owner';
  posTaxId: string | null;
}

export interface UserWithRoles extends UserProfile {
  roles: Array<{ role: string; posTaxId: string | null }>;
}

// POS Store type - camelCase
export interface PosStoreData {
  id: string;
  posTaxId: string;
  storeName: string;
  invoiceMode: 'tax_only' | 'tourist_only' | 'both';
  branchName: string;
  branchNumber: string;
  addressLine: string;
  villageNo?: string;
  road?: string;
  subDistrict: string;
  district: string;
  province: string;
  zipCode: string;
  phone: string;
  email: string;
  supportMessage: string;
  invoiceType: string;
  logoUrl?: string;
  termsAndConditions?: string;
  warrantyPolicy?: string;
  isActive: boolean;
  maxBackdateDays: number;
}

// Invoice Item type - camelCase
export interface InvoiceItemData {
  id: string;
  invoiceId: string;
  itemSequence: number;
  itemCode: string | null;
  itemName: string;
  quantity: number;
  unitPrice: number;
  freeQuantity: number;
  itemDiscount: number;
  lineTotal: number;
  hasVat: boolean;
}

// Invoice Summary type - camelCase
export interface InvoiceSummaryData {
  id: string;
  invoiceId: string;
  subtotal: number;
  totalDiscount: number;
  vatableAmount: number;
  nonVatableAmount: number;
  vatAmount: number;
  netAmount: number;
}

// Auth types - camelCase
export interface AuthSession {
  user: {
    id: string;
    email: string;
  };
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number; // Unix timestamp when accessToken expires
}

// Short invoice status (for requester scanning QR again)
export interface ShortInvoiceStatus {
  exists: boolean;
  requestType: 'invoice' | 'tourist_vat' | null;
  status: string | null;
  hasDocument: boolean;
  downloadUrl: string | null;
}

export interface IDataAdapter {
  // Buyer operations
  findBuyerBySearch(query: string, entityType: string, posTaxId: string): Promise<BuyerData[]>;
  findBuyerById(id: string): Promise<BuyerData | null>;
  createBuyer(buyer: BuyerData, posTaxId: string): Promise<string>;
  getBuyerIdFromData(buyer: BuyerData, posTaxId: string): Promise<string | null>;
  
  // POS Store operations
  validatePosStore(posTaxId: string, branchNo: string): Promise<{ isValid: boolean; storeName?: string; maxBackdateDays?: number; invoiceMode?: 'tax_only' | 'tourist_only' | 'both' }>;
  getPosStoreInfo(posTaxId: string, branchNo: string): Promise<{ 
    storeName: string; 
    supportMessage: string;
    phone: string;
    email: string;
  } | null>;
  getPosStores(userRole: 'admin' | 'store_owner' | null, userId?: string): Promise<PosStoreData[]>;
  createPosStore(store: Omit<PosStoreData, 'id'>): Promise<string>;
  updatePosStore(storeId: string, store: Partial<PosStoreData>): Promise<void>;
  deletePosStore(storeId: string): Promise<void>;
  
  // Invoice operations
  checkShortInvoiceExists(shortInvoiceNo: string, posTaxId: string, branchNo: string): Promise<boolean>;
  getShortInvoiceStatus(shortInvoiceNo: string, posTaxId: string, branchNo: string): Promise<ShortInvoiceStatus>;
  createInvoiceRequest(request: InvoiceRequest, buyerId: string | null): Promise<string>;
  getInvoiceRequests(filters?: any): Promise<any[]>;
  getInvoiceRequestById(id: string): Promise<any>;
  updateInvoiceRequest(id: string, data: { status?: string; pdfUrl?: string }): Promise<void>;
  uploadInvoiceRequestDocument(id: string, file: File): Promise<void>;
  uploadTouristVatRefundDocument(id: string, file: File): Promise<void>;
  
  // Invoice Items operations
  getInvoiceItems(invoiceId: string): Promise<InvoiceItemData[]>;
  getInvoiceItemById(itemId: string): Promise<InvoiceItemData | null>;
  createInvoiceItem(invoiceId: string, item: Omit<InvoiceItemData, 'id' | 'invoiceId'>): Promise<string>;
  updateInvoiceItem(itemId: string, item: Partial<InvoiceItemData>): Promise<void>;
  deleteInvoiceItem(itemId: string): Promise<void>;
  
  // Invoice Summary operations
  getInvoiceSummary(invoiceId: string): Promise<InvoiceSummaryData | null>;
  createInvoiceSummary(invoiceId: string, summary: Omit<InvoiceSummaryData, 'id' | 'invoiceId'>): Promise<string>;
  updateInvoiceSummary(summaryId: string, summary: Partial<InvoiceSummaryData>): Promise<void>;
  
  // User/Role operations
  getUserRole(userId: string): Promise<{ role: 'admin' | 'store_owner' | null }>;
  getUsersWithRoles(): Promise<UserWithRoles[]>;
  addUserRole(userId: string, role: 'admin' | 'store_owner', posTaxId?: string): Promise<void>;
  removeUserRole(userId: string, role: 'admin' | 'store_owner'): Promise<void>;
  
  // Admin setup and management
  setupFirstAdmin?(email: string, password: string, fullName: string): Promise<{ userId: string }>;
  checkAdminExists(): Promise<{ adminExists: boolean }>;
}

// Auth adapter interface (REST API / Express + MSSQL)
export interface IAuthAdapter {
  signUp(email: string, password: string, fullName: string): Promise<{ error: any }>;
  signIn(email: string, password: string): Promise<{ session: AuthSession | null; error: any }>;
  signOut(): Promise<{ error: any }>;
  getSession(): Promise<{ session: AuthSession | null; error: any }>;
  onAuthStateChange(callback: (event: string, session: AuthSession | null) => void): { data: { subscription: { unsubscribe: () => void } } };
}
