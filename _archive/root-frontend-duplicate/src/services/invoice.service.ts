import { dataAdapter } from '@/lib/api-config';
import { InvoiceRequest } from '@/types/invoice';
import { buyerService } from './buyer.service';
import type { ShortInvoiceStatus } from '@/adapters/types';

export class InvoiceService {
  async checkInvoiceExists(shortInvoiceNo: string, posTaxId: string, branchNo: string): Promise<boolean> {
    return await dataAdapter.checkShortInvoiceExists(shortInvoiceNo, posTaxId, branchNo);
  }

  async getShortInvoiceStatus(shortInvoiceNo: string, posTaxId: string, branchNo: string): Promise<ShortInvoiceStatus> {
    return await dataAdapter.getShortInvoiceStatus(shortInvoiceNo, posTaxId, branchNo);
  }

  async createInvoiceRequest(request: InvoiceRequest): Promise<string> {
    // 1. ตรวจสอบ POS Tax ID และ Branch Number ว่ามีในระบบและยังใช้งานได้หรือไม่
    const posValidation = await dataAdapter.validatePosStore(request.shortInvoice.posTaxId, request.shortInvoice.branchNo);
    if (!posValidation.isValid) {
      throw new Error(`เลขผู้เสียภาษี ${request.shortInvoice.posTaxId} สาขา ${request.shortInvoice.branchNo} ไม่มีในระบบหรือถูกปิดการใช้งาน กรุณาติดต่อร้านค้าเพื่อตรวจสอบ`);
    }
    
    // 2. สร้าง/หา buyer profile
    // PDPA Compliance: เก็บข้อมูลเฉพาะนิติบุคคลเท่านั้น บุคคลธรรมดาต้องกรอกใหม่ทุกครั้ง
    let buyerId: string | null = null;
    if (request.buyer.entityType === 'company') {
      buyerId = await buyerService.createOrGetBuyer(request.buyer, request.shortInvoice.posTaxId);
    }
    
    // 3. ตรวจสอบว่าเคยสร้าง invoice request แล้วหรือไม่
    const exists = await this.checkInvoiceExists(
      request.shortInvoice.shortInvoiceNo,
      request.shortInvoice.posTaxId,
      request.shortInvoice.branchNo
    );
    
    if (exists) {
      throw new Error('เลขที่ใบกำกับภาษีนี้ (สาขา ' + request.shortInvoice.branchNo + ') ถูกใช้ไปแล้ว');
    }
    
    // 4. สร้าง invoice request (buyerId จะเป็น null สำหรับบุคคลธรรมดา)
    const requestId = await dataAdapter.createInvoiceRequest(request, buyerId);
    
    return requestId;
  }

  async getInvoiceRequests(filters?: {
    status?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    return await dataAdapter.getInvoiceRequests(filters);
  }

  async getInvoiceRequestById(id: string) {
    return await dataAdapter.getInvoiceRequestById(id);
  }
}

export const invoiceService = new InvoiceService();
