import { dataAdapter } from '@/lib/api-config';
import { BuyerData } from '@/types/invoice';

export class BuyerService {
  async searchBuyer(query: string, entityType: 'individual' | 'company', posTaxId: string): Promise<BuyerData[]> {
    if (!query.trim()) {
      throw new Error('กรุณากรอกข้อมูลค้นหา');
    }
    
    const result = await dataAdapter.findBuyerBySearch(query, entityType, posTaxId);
    return result;
  }

  async getBuyerById(id: string): Promise<BuyerData | null> {
    return await dataAdapter.findBuyerById(id);
  }

  async createOrGetBuyer(buyer: BuyerData, posTaxId: string): Promise<string> {
    // ตรวจสอบว่ามีข้อมูลอยู่แล้วหรือไม่
    const existingBuyerId = await dataAdapter.getBuyerIdFromData(buyer, posTaxId);
    
    if (existingBuyerId) {
      return existingBuyerId;
    }
    
    // ถ้าไม่มี ให้สร้างใหม่
    return await dataAdapter.createBuyer(buyer, posTaxId);
  }
}

export const buyerService = new BuyerService();
