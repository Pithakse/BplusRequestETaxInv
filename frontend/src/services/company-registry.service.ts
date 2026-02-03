import { CompanyRegistrationInfo } from '@/types/invoice';

// Revenue Department VAT Service API Configuration
const RD_VAT_SERVICE_URL = 'https://rdws.rd.go.th/serviceRD3/vatserviceRD3.asmx';
const RD_USERNAME = 'anonymous';
const RD_PASSWORD = 'anonymous';

/**
 * Service สำหรับเชื่อมต่อกับ Web Service ของกรมสรรพากร (Revenue Department)
 * เพื่อค้นหาข้อมูลผู้ประกอบการจดทะเบียนภาษีมูลค่าเพิ่มจากเลขผู้เสียภาษี
 * 
 * API รองรับการค้นหาทั้งสำนักงานใหญ่และสาขา โดยข้อมูลจะแสดงที่อยู่ตามสาขาที่ระบุ
 */
export class CompanyRegistryService {
  /**
   * ค้นหาข้อมูลนิติบุคคลจากเลขผู้เสียภาษี (สำนักงานใหญ่)
   * @param taxId เลขผู้เสียภาษี 13 หลัก
   * @returns ข้อมูลนิติบุคคลที่ลงทะเบียนไว้ หรือ null ถ้าไม่พบ
   */
  async searchCompanyByTaxId(taxId: string): Promise<CompanyRegistrationInfo | null> {
    return this.searchCompany(taxId, '00000');
  }

  /**
   * ค้นหาข้อมูลนิติบุคคลจากเลขผู้เสียภาษีและเลขสาขา
   * @param taxId เลขผู้เสียภาษี 13 หลัก
   * @param branchNumber เลขสาขา 5 หลัก (00001, 00002, ...)
   * @returns ข้อมูลนิติบุคคลที่ลงทะเบียนไว้ หรือ null ถ้าไม่พบ
   */
  async searchCompanyByBranch(taxId: string, branchNumber: string): Promise<CompanyRegistrationInfo | null> {
    // Convert branch number to integer for API call (remove leading zeros)
    const branchNum = parseInt(branchNumber, 10);
    const normalizedBranch = branchNum.toString();
    
    return this.searchCompany(taxId, normalizedBranch);
  }

  /**
   * ค้นหาข้อมูลนิติบุคคลจากเลขผู้เสียภาษีและเลขสาขา
   * @param taxId เลขผู้เสียภาษี 13 หลัก
   * @param branchNumber เลขสาขา (0 = สำนักงานใหญ่, 1-n = สาขา)
   * @returns ข้อมูลนิติบุคคลที่ลงทะเบียนไว้ หรือ null ถ้าไม่พบ
   * @private
   */
  private async searchCompany(taxId: string, branchNumber: string): Promise<CompanyRegistrationInfo | null> {
    // Validate tax ID format
    if (!taxId || taxId.length !== 13) {
      console.error('Invalid tax ID format - must be 13 digits');
      return null;
    }

    const isHeadOffice = branchNumber === '0' || branchNumber === '00000';

    // ⭐ NEW LOGIC: Check branch number first, then route to correct API
    if (isHeadOffice) {
      // Head office → Try DBD API first, fallback to RD API if DBD fails
      try {
        const dbdResult = await this.callDbdOpenApi(taxId);
        if (dbdResult) {
          return dbdResult;
        }
      } catch (error) {
      }
      
      // Fallback to RD API for head office
      try {
        return await this.callRdVatService(taxId, '0');
      } catch (rdError) {
        throw new Error('ไม่สามารถเชื่อมต่อกับระบบตรวจสอบข้อมูลนิติบุคคลได้ กรุณาลองใหม่อีกครั้ง');
      }
    } else {
      // Branch office → Use RD API ONLY (no fallback)
      return await this.callRdVatService(taxId, branchNumber);
    }
  }

  /**
   * ค้นหาข้อมูลนิติบุคคลจาก DBD Open API (ใช้เมื่อ RD API ไม่พร้อมหรือไม่พบข้อมูล)
   * @param taxId เลขผู้เสียภาษี 13 หลัก
   * @returns ข้อมูลนิติบุคคล หรือ null
   * @private
   */
  private async callDbdOpenApi(taxId: string): Promise<CompanyRegistrationInfo | null> {
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';
      const functionUrl = `${baseUrl}/api/registry/dbd-lookup`;
      
      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ juristicId: taxId })
      });


      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        // If 404 = not found → return null (expected case)
        if (response.status === 404) {
          return null;
        }
        
        throw new Error(errorData?.detail || `DBD API error: ${response.status}`);
      }

      const result = await response.json();
      return result as CompanyRegistrationInfo;

    } catch (error) {
      console.error('Error calling Backend DBD API:', error);
      throw error; // ให้ UI แสดง error toast ต่อ
    }
  }

  /**
   * เรียกใช้ Revenue Department VAT Service ผ่าน Backend API (Express)
   * @param taxId เลขผู้เสียภาษี 13 หลัก
   * @param branchNumber เลขสาขา (0 = สำนักงานใหญ่)
   * @returns ข้อมูลนิติบุคคล หรือ null
   * @private
   */
  private async callRdVatService(taxId: string, branchNumber: string): Promise<CompanyRegistrationInfo | null> {
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';
      const functionUrl = `${baseUrl}/api/registry/rd-vat-lookup`;
      
      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          taxId,
          branchNumber
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        if (response.status === 404) {
          return null;
        }
        
        throw new Error(errorData?.detail || `RD API error: ${response.status}`);
      }

      const result = await response.json();
      return result as CompanyRegistrationInfo;

    } catch (error) {
      console.error('Error from Backend RD service:', error);
      throw error;
    }
  }
}

export const companyRegistryService = new CompanyRegistryService();
