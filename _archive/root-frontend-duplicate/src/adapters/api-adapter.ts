import { IDataAdapter, PosStoreData, InvoiceItemData, InvoiceSummaryData, UserWithRoles } from './types';
import { BuyerData, InvoiceRequest } from '@/types/invoice';

export class APIAdapter implements IDataAdapter {
  private baseUrl: string;
  private getAccessToken: (() => Promise<string | null>) | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  // Set token getter function (called from api-config.ts to avoid circular dependency)
  setTokenGetter(getter: () => Promise<string | null>) {
    this.getAccessToken = getter;
  }

  // Get auth headers with valid access token
  private async getAuthHeaders(): Promise<HeadersInit> {
    const headers: HeadersInit = { 'Content-Type': 'application/json' };
    
    if (this.getAccessToken) {
      const token = await this.getAccessToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
    
    return headers;
  }

  // =====================
  // Buyer operations (Public - no auth required)
  // =====================
  async findBuyerBySearch(query: string, entityType: string, posTaxId: string): Promise<BuyerData[]> {
    const response = await fetch(
      `${this.baseUrl}/api/buyers/search?q=${encodeURIComponent(query)}&type=${entityType}&posTaxId=${posTaxId}`
    );
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data) ? data : [data];
  }

  async findBuyerById(id: string): Promise<BuyerData | null> {
    const response = await fetch(`${this.baseUrl}/api/buyers/${id}`);
    if (!response.ok) return null;
    return await response.json();
  }

  async createBuyer(buyer: BuyerData, posTaxId: string): Promise<string> {
    // Send camelCase fields - backend handles mapping to snake_case
    const buyerPayload = { ...buyer, posTaxId };
      
    const response = await fetch(`${this.baseUrl}/api/buyers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buyerPayload)
    });
    
    if (!response.ok) throw new Error('Failed to create buyer');
    const data = await response.json();
    return data.buyerId;
  }

  async getBuyerIdFromData(buyer: BuyerData, posTaxId: string): Promise<string | null> {
    const searchKey = buyer.entityType === 'individual' ? buyer.citizenId : buyer.companyTaxId;
    const existingBuyers = await this.findBuyerBySearch(searchKey, buyer.entityType, posTaxId);
    if (!existingBuyers || existingBuyers.length === 0) return null;
    return (existingBuyers[0] as any).id || null;
  }

  // =====================
  // POS Store operations
  // =====================
  
  // Public - no auth required (for QR scan)
  async validatePosStore(posTaxId: string, branchNo: string): Promise<{ isValid: boolean; storeName?: string; maxBackdateDays?: number; invoiceMode?: 'tax_only' | 'tourist_only' | 'both' }> {
    const response = await fetch(`${this.baseUrl}/api/pos-stores/validate/${posTaxId}/${branchNo}`);
    if (!response.ok) {
      let errorMessage = 'Failed to validate POS store';
      try {
        const errorData = await response.json();
        errorMessage = errorData.detail || errorData.message || errorMessage;
      } catch {
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }
    return response.json();
  }

  // Public - no auth required (for QR scan)
  async getPosStoreInfo(posTaxId: string, branchNo: string): Promise<{ 
    storeName: string; supportMessage: string; phone: string; email: string;
  } | null> {
    const response = await fetch(`${this.baseUrl}/api/pos-stores/${posTaxId}/${branchNo}`);
    if (!response.ok) return null;
    return await response.json();
  }

  // Requires auth - Admin or Store Owner
  async getPosStores(userRole: 'admin' | 'store_owner' | null, userId?: string): Promise<PosStoreData[]> {
    const params = new URLSearchParams();
    if (userRole) params.append('role', userRole);
    if (userId) params.append('userId', userId);
    
    const response = await fetch(`${this.baseUrl}/api/pos-stores?${params}`, {
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch POS stores');
    return await response.json();
  }

  // Requires auth - Admin only
  async createPosStore(store: Omit<PosStoreData, 'id'>): Promise<string> {
    const response = await fetch(`${this.baseUrl}/api/pos-stores`, {
      method: 'POST',
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(store)
    });
    if (!response.ok) throw new Error('Failed to create POS store');
    const data = await response.json();
    return data.storeId;
  }

  // Requires auth - Admin or Store Owner
  async updatePosStore(storeId: string, store: Partial<PosStoreData>): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/pos-stores/${storeId}`, {
      method: 'PUT',
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(store)
    });
    if (!response.ok) throw new Error('Failed to update POS store');
  }

  // Requires auth - Admin only
  async deletePosStore(storeId: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/pos-stores/${storeId}`, {
      method: 'DELETE',
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete POS store');
  }

  // =====================
  // Invoice operations
  // =====================

  // Public - no auth required
  async checkShortInvoiceExists(shortInvoiceNo: string, posTaxId: string, branchNo: string): Promise<boolean> {
    const response = await fetch(
      `${this.baseUrl}/api/short-invoices/check?shortInvoiceNo=${shortInvoiceNo}&posTaxId=${posTaxId}&branchNo=${branchNo}`
    );
    if (!response.ok) {
      let errorMessage = 'Failed to check invoice existence';
      try {
        const errorData = await response.json();
        errorMessage = errorData.detail || errorData.message || errorMessage;
      } catch {
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }
    const data = await response.json();
    return data.exists;
  }

  async getShortInvoiceStatus(shortInvoiceNo: string, posTaxId: string, branchNo: string): Promise<import('./types').ShortInvoiceStatus> {
    const response = await fetch(
      `${this.baseUrl}/api/short-invoices/status?shortInvoiceNo=${encodeURIComponent(shortInvoiceNo)}&posTaxId=${posTaxId}&branchNo=${branchNo}`
    );
    if (!response.ok) throw new Error('Failed to get request status');
    return response.json();
  }

  async uploadInvoiceRequestDocument(id: string, file: File): Promise<void> {
    const formData = new FormData();
    formData.append('document', file);
    const headers: Record<string, string> = {};
    if (this.getAccessToken) {
      const token = await this.getAccessToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    const response = await fetch(`${this.baseUrl}/api/invoice-requests/${id}/document`, {
      method: 'POST',
      headers,
      body: formData
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || err.message || 'Upload failed');
    }
  }

  async uploadTouristVatRefundDocument(id: string, file: File): Promise<void> {
    const formData = new FormData();
    formData.append('document', file);
    const headers: Record<string, string> = {};
    if (this.getAccessToken) {
      const token = await this.getAccessToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    const response = await fetch(`${this.baseUrl}/api/tourist-vat-refunds/${id}/document`, {
      method: 'POST',
      headers,
      body: formData
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || err.message || 'Upload failed');
    }
  }

  // Public - no auth required (buyer submits request)
  async createInvoiceRequest(request: InvoiceRequest, buyerId: string | null): Promise<string> {
    const response = await fetch(`${this.baseUrl}/api/invoice-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...request, buyerId })
    });
    if (!response.ok) throw new Error('Failed to create invoice request');
    const data = await response.json();
    return data.requestId;
  }

  // Requires auth - Admin or Store Owner
  async getInvoiceRequests(filters?: any): Promise<any[]> {
    const params = new URLSearchParams(filters || {});
    const response = await fetch(`${this.baseUrl}/api/invoice-requests?${params}`, {
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch invoice requests');
    return await response.json();
  }

  // Requires auth
  async getInvoiceRequestById(id: string): Promise<any> {
    const response = await fetch(`${this.baseUrl}/api/invoice-requests/${id}`, {
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch invoice request');
    return await response.json();
  }

  // Requires auth - Admin or Store Owner
  async updateInvoiceRequest(id: string, data: { status?: string; pdfUrl?: string }): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/invoice-requests/${id}`, {
      method: 'PUT',
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Failed to update invoice request');
  }

  // =====================
  // Invoice Items operations
  // =====================

  // Requires auth
  async getInvoiceItems(invoiceId: string): Promise<InvoiceItemData[]> {
    const response = await fetch(`${this.baseUrl}/api/invoice-requests/${invoiceId}/items`, {
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch invoice items');
    return await response.json();
  }

  // Requires auth
  async getInvoiceItemById(itemId: string): Promise<InvoiceItemData | null> {
    const response = await fetch(`${this.baseUrl}/api/invoice-items/${itemId}`, {
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) return null;
    return await response.json();
  }

  // Requires auth - Admin or Store Owner
  async updateInvoiceItem(itemId: string, item: Partial<InvoiceItemData>): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/invoice-items/${itemId}`, {
      method: 'PUT',
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(item)
    });
    if (!response.ok) throw new Error('Failed to update invoice item');
  }

  // Requires auth - Admin or Store Owner
  async deleteInvoiceItem(itemId: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/invoice-items/${itemId}`, {
      method: 'DELETE',
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete invoice item');
  }

  // Requires auth - Admin or Store Owner
  async createInvoiceItem(invoiceId: string, item: Omit<InvoiceItemData, 'id' | 'invoiceId'>): Promise<string> {
    const response = await fetch(`${this.baseUrl}/api/invoice-requests/${invoiceId}/items`, {
      method: 'POST',
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(item)
    });
    if (!response.ok) throw new Error('Failed to create invoice item');
    const data = await response.json();
    return data.itemId;
  }

  // =====================
  // Invoice Summary operations
  // =====================

  // Requires auth
  async getInvoiceSummary(invoiceId: string): Promise<InvoiceSummaryData | null> {
    const response = await fetch(`${this.baseUrl}/api/invoice-requests/${invoiceId}/summary`, {
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) return null;
    return await response.json();
  }

  // Requires auth - Admin or Store Owner
  async updateInvoiceSummary(summaryId: string, summary: Partial<InvoiceSummaryData>): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/invoice-summaries/${summaryId}`, {
      method: 'PUT',
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(summary)
    });
    if (!response.ok) throw new Error('Failed to update invoice summary');
  }

  // Requires auth - Admin or Store Owner
  async createInvoiceSummary(invoiceId: string, summary: Omit<InvoiceSummaryData, 'id' | 'invoiceId'>): Promise<string> {
    const response = await fetch(`${this.baseUrl}/api/invoice-requests/${invoiceId}/summary`, {
      method: 'POST',
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(summary)
    });
    if (!response.ok) throw new Error('Failed to create invoice summary');
    const data = await response.json();
    return data.summaryId;
  }

  // =====================
  // User/Role operations
  // =====================

  // Requires auth
  async getUserRole(userId: string): Promise<{ role: 'admin' | 'store_owner' | null }> {
    const response = await fetch(`${this.baseUrl}/api/users/${userId}/role`, {
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) return { role: null };
    return await response.json();
  }

  // Requires auth - Admin only
  async getUsersWithRoles(): Promise<UserWithRoles[]> {
    const response = await fetch(`${this.baseUrl}/api/users`, {
      headers: await this.getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch users');
    return await response.json();
  }

  // Requires auth - Admin only
  async addUserRole(userId: string, role: 'admin' | 'store_owner', posTaxId?: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/users/${userId}/roles`, {
      method: 'POST',
      headers: await this.getAuthHeaders(),
      body: JSON.stringify({ role, posTaxId })
    });
    if (!response.ok) throw new Error('Failed to add user role');
  }

  // Requires auth - Admin only
  async removeUserRole(userId: string, role: 'admin' | 'store_owner'): Promise<void> {
    const response = await fetch(`${this.baseUrl}/api/users/${userId}/roles`, {
      method: 'DELETE',
      headers: await this.getAuthHeaders(),
      body: JSON.stringify({ role })
    });
    if (!response.ok) throw new Error('Failed to remove user role');
  }

  // =====================
  // Admin setup (Public - one-time setup)
  // =====================

  async setupFirstAdmin(email: string, password: string, fullName: string): Promise<{ userId: string }> {
    const response = await fetch(`${this.baseUrl}/api/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, fullName })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to setup admin');
    }
    return await response.json();
  }

  async checkAdminExists(): Promise<{ adminExists: boolean }> {
    const response = await fetch(`${this.baseUrl}/api/admin/check`);
    if (!response.ok) throw new Error('Failed to check admin status');
    return await response.json();
  }
}
