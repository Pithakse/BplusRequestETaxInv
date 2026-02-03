import { TouristVatRefundRequest, TouristVatRefund } from '@/types/invoice';
import { dataAdapter } from '@/lib/api-config';

export class TouristVatRefundService {
  async createTouristVatRefund(request: TouristVatRefundRequest): Promise<string> {
    // Validate POS store and check invoice_mode
    const posValidation = await dataAdapter.validatePosStore(
      request.shortInvoice.posTaxId, 
      request.shortInvoice.branchNo
    );
    
    if (!posValidation.isValid) {
      throw new Error(
        `เลขผู้เสียภาษี ${request.shortInvoice.posTaxId} สาขา ${request.shortInvoice.branchNo} ไม่มีในระบบหรือถูกปิดการใช้งาน กรุณาติดต่อร้านค้าเพื่อตรวจสอบ`
      );
    }

    // Check if store supports tourist mode
    if (posValidation.invoiceMode !== 'tourist_only' && posValidation.invoiceMode !== 'both') {
      throw new Error(
        `ร้านค้านี้ไม่รองรับการขอ e-VAT Refund for Tourist (invoice_mode: ${posValidation.invoiceMode})`
      );
    }

    // Call API to create tourist VAT refund
    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'}/api/tourist-vat-refunds`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create tourist VAT refund');
    }

    const result = await response.json();
    return result.id;
  }

  async getTouristVatRefunds(filters?: {
    status?: string;
    posTaxId?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<TouristVatRefund[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.posTaxId) params.append('posTaxId', filters.posTaxId);
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.limit) params.append('limit', filters.limit.toString());

    const token = localStorage.getItem('access_token') || localStorage.getItem('accessToken');
    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'}/api/tourist-vat-refunds?${params}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch tourist VAT refunds');
    }

    return await response.json();
  }

  async getTouristVatRefundById(id: string): Promise<TouristVatRefund> {
    const token = localStorage.getItem('access_token') || localStorage.getItem('accessToken');
    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'}/api/tourist-vat-refunds/${id}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch tourist VAT refund');
    }

    return await response.json();
  }

  async getTouristVatRefundByIdFull(id: string): Promise<{ refund: TouristVatRefund & { store?: any } }> {
    const token = localStorage.getItem('access_token') || localStorage.getItem('accessToken');
    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'}/api/tourist-vat-refunds/${id}/full`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch full tourist VAT refund');
    }

    return await response.json();
  }
}

export const touristVatRefundService = new TouristVatRefundService();
