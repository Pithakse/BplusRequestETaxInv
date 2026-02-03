import { dataAdapter } from '@/lib/api-config';
import { PosStoreData } from '@/adapters/types';

export class PosStoreService {
  /**
   * Validate if POS store exists and is active
   */
  async validatePosStore(posTaxId: string, branchNo: string): Promise<{
    isValid: boolean;
    storeName?: string;
    maxBackdateDays?: number;
    invoiceMode?: 'tax_only' | 'tourist_only' | 'both';
  }> {
    return await dataAdapter.validatePosStore(posTaxId, branchNo);
  }

  /**
   * Get POS store info (name, support message, contact)
   */
  async getPosStoreInfo(posTaxId: string, branchNo: string): Promise<{
    storeName: string;
    supportMessage: string;
    phone: string;
    email: string;
  } | null> {
    return await dataAdapter.getPosStoreInfo(posTaxId, branchNo);
  }

  /**
   * Get list of POS stores based on user role
   */
  async getPosStores(userRole: 'admin' | 'store_owner' | null, userId?: string): Promise<PosStoreData[]> {
    return await dataAdapter.getPosStores(userRole, userId);
  }

  /**
   * Create a new POS store
   */
  async createPosStore(store: Omit<PosStoreData, 'id'>): Promise<string> {
    return await dataAdapter.createPosStore(store);
  }

  /**
   * Update an existing POS store
   */
  async updatePosStore(storeId: string, store: Partial<PosStoreData>): Promise<void> {
    return await dataAdapter.updatePosStore(storeId, store);
  }
}

export const posStoreService = new PosStoreService();
