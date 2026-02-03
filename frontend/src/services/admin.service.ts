import { dataAdapter } from '@/lib/api-config';
import { PosStoreData, InvoiceItemData, InvoiceSummaryData, UserWithRoles } from '@/adapters/types';

// Re-export types for backward compatibility
export type { PosStoreData as PosStore, InvoiceItemData as InvoiceItem, InvoiceSummaryData as InvoiceSummary, UserWithRoles };

export interface UserRole {
  userId: string;
  role: string;
  posTaxId: string | null;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
}

export class AdminService {
  /**
   * Get user role by user ID
   */
  async getUserRole(userId: string): Promise<{ role: 'admin' | 'store_owner' | null; error: any }> {
    try {
      const result = await dataAdapter.getUserRole(userId);
      return { role: result.role, error: null };
    } catch (error: any) {
      return { role: null, error };
    }
  }

  /**
   * Get all users with their roles (admin only)
   */
  async getUsersWithRoles(): Promise<{ users: UserWithRoles[]; error: any }> {
    try {
      const users = await dataAdapter.getUsersWithRoles();
      return { users, error: null };
    } catch (error: any) {
      return { users: [], error };
    }
  }

  /**
   * Get POS stores (filtered by user role)
   */
  async getPosStores(userRole: 'admin' | 'store_owner' | null, userId?: string): Promise<{ stores: PosStoreData[]; error: any }> {
    try {
      const stores = await dataAdapter.getPosStores(userRole, userId);
      return { stores, error: null };
    } catch (error: any) {
      return { stores: [], error };
    }
  }

  /**
   * Get invoice requests with related data
   */
  async getInvoiceRequests(selectedStore?: string): Promise<{ requests: any[]; error: any }> {
    try {
      const filters = selectedStore && selectedStore !== 'all' ? { posTaxId: selectedStore } : {};
      const requests = await dataAdapter.getInvoiceRequests(filters);
      
      // Fetch additional data for each request (items and summary)
      const enrichedRequests = await Promise.all(
        requests.map(async (item) => {
          const [summary, items] = await Promise.all([
            dataAdapter.getInvoiceSummary(item.id),
            dataAdapter.getInvoiceItems(item.id)
          ]);

          // Sort items by sequence - use camelCase
          const sortedItems = items.sort((a, b) => a.itemSequence - b.itemSequence);

          return {
            ...item,
            invoiceItems: sortedItems,
            invoiceSummaries: summary
            // posStores is already populated from join query
          };
        })
      );

      return { requests: enrichedRequests, error: null };
    } catch (error: any) {
      return { requests: [], error };
    }
  }

  /**
   * Get invoice summary by invoice ID
   */
  async getInvoiceSummary(invoiceId: string): Promise<{ summary: InvoiceSummaryData | null; error: any }> {
    try {
      const summary = await dataAdapter.getInvoiceSummary(invoiceId);
      return { summary, error: null };
    } catch (error: any) {
      return { summary: null, error };
    }
  }

  /**
   * Update invoice summary
   */
  async updateInvoiceSummary(summaryId: string, summary: Partial<InvoiceSummaryData>): Promise<{ error: any }> {
    try {
      await dataAdapter.updateInvoiceSummary(summaryId, summary);
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  }

  /**
   * Get invoice items by invoice ID
   */
  async getInvoiceItems(invoiceId: string): Promise<{ items: InvoiceItemData[]; error: any }> {
    try {
      const items = await dataAdapter.getInvoiceItems(invoiceId);
      return { items, error: null };
    } catch (error: any) {
      return { items: [], error };
    }
  }

  /**
   * Update invoice item
   */
  async updateInvoiceItem(itemId: string, item: Partial<InvoiceItemData>): Promise<{ error: any }> {
    try {
      await dataAdapter.updateInvoiceItem(itemId, item);
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  }

  /**
   * Add new user role
   */
  async addUserRole(userId: string, role: string, posTaxId?: string): Promise<{ error: any }> {
    try {
      await dataAdapter.addUserRole(userId, role as 'admin' | 'store_owner', posTaxId);
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  }

  /**
   * Update POS store
   */
  async updatePosStore(storeId: string, store: Partial<PosStoreData>): Promise<{ error: any }> {
    try {
      await dataAdapter.updatePosStore(storeId, store);
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  }

  /**
   * Create new POS store
   */
  async createPosStore(store: Omit<PosStoreData, 'id'>): Promise<{ storeId: string | null; error: any }> {
    try {
      const storeId = await dataAdapter.createPosStore(store);
      return { storeId, error: null };
    } catch (error: any) {
      return { storeId: null, error };
    }
  }

  /**
   * Setup first admin (for API mode with empty database)
   */
  async setupFirstAdmin(email: string, password: string, fullName: string): Promise<{ userId: string | null; error: any }> {
    try {
      if (dataAdapter.setupFirstAdmin) {
        const result = await dataAdapter.setupFirstAdmin(email, password, fullName);
        return { userId: result.userId, error: null };
      }
      return { userId: null, error: { message: 'Setup first admin not available' } };
    } catch (error: any) {
      return { userId: null, error };
    }
  }

  /**
   * Check if admin exists in the system
   */
  async checkAdminExists(): Promise<{ adminExists: boolean; error: any }> {
    try {
      const result = await dataAdapter.checkAdminExists();
      return { adminExists: result.adminExists, error: null };
    } catch (error: any) {
      return { adminExists: false, error };
    }
  }

  /**
   * Remove role from user
   */
  async removeUserRole(userId: string, role: string): Promise<{ error: any }> {
    try {
      await dataAdapter.removeUserRole(userId, role as 'admin' | 'store_owner');
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  }

  /**
   * Update invoice request (status, pdfUrl)
   */
  async updateInvoiceRequest(id: string, data: { status?: string; pdfUrl?: string }): Promise<{ error: any }> {
    try {
      await dataAdapter.updateInvoiceRequest(id, data);
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  }

  /**
   * Get tourist VAT refunds with optional filters
   */
  async getTouristVatRefunds(selectedStore?: string): Promise<{ refunds: any[]; error: any }> {
    try {
      const { touristVatRefundService } = await import('@/services/tourist-vat-refund.service');
      const filters = selectedStore && selectedStore !== 'all' ? { posTaxId: selectedStore } : {};
      const refunds = await touristVatRefundService.getTouristVatRefunds(filters);
      return { refunds, error: null };
    } catch (error: any) {
      return { refunds: [], error };
    }
  }

  /**
   * Test .env settings (admin only): email, line, dbd, rd
   */
  async testSettings(test: 'email' | 'line' | 'dbd' | 'rd', email?: string): Promise<{ ok: boolean; message: string; error?: any }> {
    try {
      const token = await this.getAccessToken();
      if (!token) return { ok: false, message: 'Not logged in', error: { message: 'Not logged in' } };
      const res = await fetch(`${this.getBaseUrl()}/api/admin/settings/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ test, email: email || undefined })
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, message: data.detail || data.title || 'Test failed', error: data };
      return { ok: data.ok !== false, message: data.message || '' };
    } catch (e: any) {
      return { ok: false, message: e.message || 'Network error', error: e };
    }
  }

  /**
   * Resend verification email to user (admin only)
   */
  async resendVerificationEmail(userId: string): Promise<{ ok: boolean; message: string; error?: any }> {
    try {
      const token = await this.getAccessToken();
      if (!token) return { ok: false, message: 'Not logged in', error: { message: 'Not logged in' } };
      const res = await fetch(`${this.getBaseUrl()}/api/admin/users/${userId}/resend-verification`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, message: data.detail || data.title || 'Failed', error: data };
      return { ok: data.ok !== false, message: data.message || '' };
    } catch (e: any) {
      return { ok: false, message: e.message || 'Network error', error: e };
    }
  }

  /**
   * Delete user so they can re-register (admin only)
   */
  async deleteUser(userId: string): Promise<{ error: any }> {
    try {
      const token = await this.getAccessToken();
      if (!token) return { error: { message: 'Not logged in' } };
      const res = await fetch(`${this.getBaseUrl()}/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const data = await res.json();
        return { error: { message: data.detail || data.title || 'Failed to delete' } };
      }
      return { error: null };
    } catch (e: any) {
      return { error: e };
    }
  }

  private getBaseUrl(): string {
    return import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';
  }

  private async getAccessToken(): Promise<string | null> {
    try {
      const stored = localStorage.getItem('auth_session');
      if (!stored) return null;
      const session = JSON.parse(stored);
      return session?.accessToken ?? null;
    } catch {
      return null;
    }
  }
}

export const adminService = new AdminService();
