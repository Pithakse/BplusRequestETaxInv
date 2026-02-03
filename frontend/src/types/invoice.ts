export type EntityType = "individual" | "company";

export interface ShortInvoiceData {
  shortInvoiceNo: string;
  invoiceDate: string;
  amount: number;
  posTaxId: string;
  branchNo: string;
}

export interface IndividualBuyerData {
  entityType: "individual";
  fullName: string;
  citizenId: string;
  addressLine: string;
  villageNo?: string;
  road?: string;
  subDistrict: string;
  district: string;
  province: string;
  zipCode: string;
  phone: string;
  email: string; // เปลี่ยนเป็น required
  lineUserId?: string;
}

export interface CompanyBuyerData {
  entityType: "company";
  companyType: string;
  companyName: string;
  companyTaxId: string;
  branchNumber: string; // เพิ่ม field ใหม่
  branchName: string; // เพิ่ม field ใหม่
  addressLine: string;
  villageNo?: string;
  road?: string;
  subDistrict: string;
  district: string;
  province: string;
  zipCode: string;
  phone: string;
  email: string; // เปลี่ยนเป็น required
  lineUserId?: string;
}

export type BuyerData = IndividualBuyerData | CompanyBuyerData;

export interface InvoiceRequest {
  shortInvoice: ShortInvoiceData;
  buyer: BuyerData;
  channel: "WEB" | "LINE";
  oaId?: string;
  liffId?: string;
}

// เพิ่ม type สำหรับ POS Store
export type InvoiceType = "e_tax_invoice" | "full_tax_invoice";
export type InvoiceMode = "tax_only" | "tourist_only" | "both";

export interface PosStore {
  id: string;
  storeName: string;
  posTaxId: string;
  invoiceType: InvoiceType;
  invoiceMode: InvoiceMode;
  branchNumber: string;
  branchName: string;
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
  logoUrl?: string;
  termsAndConditions?: string;
  warrantyPolicy?: string;
}

// เพิ่ม interface สำหรับ response จาก RD/DBD API
export interface CompanyRegistrationInfo {
  companyName: string;
  companyTaxId: string;
  addressLine: string;
  villageNo?: string;
  road?: string;
  subDistrict: string;
  district: string;
  province: string;
  zipCode: string;
  branchNumber?: string;
  branchName?: string;
  registrationDate?: string;
}

// ============================================
// Tourist VAT Refund (e-VRT) Types
// ============================================

export interface TouristData {
  firstName: string;
  lastName: string;
  country: string;
  passportNo: string; // บังคับ
  passportExpiryDate?: string; // วันหมดอายุ
  entryDate?: string; // วันเข้า
  exitDate?: string; // วันออก
  email?: string; // เสริม
}

export interface TouristVatRefundItem {
  itemSequence: number;
  itemCode?: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  vatAmount: number;
  luxuryFlag: boolean; // สินค้าฟุ่มเฟือย
  posNumber?: string; // เลขที่ POS
}

export interface TouristVatRefundRequest {
  shortInvoice: ShortInvoiceData;
  tourist: TouristData;
  items: TouristVatRefundItem[];
  invoiceNo: string; // เลขที่ใบกำกับภาษี
  invoiceDate: string; // วันที่เอกสาร
  totalAmount: number; // ยอดรวมทั้งบิล
  channel: "WEB" | "LINE";
  oaId?: string;
  liffId?: string;
}

export interface TouristVatRefund {
  id: string;
  shortInvoiceNo: string;
  invoiceDate: string;
  invoiceNo: string;
  posTaxId: string;
  branchNo: string;
  tourist: TouristData;
  items: TouristVatRefundItem[];
  totalAmount: number;
  status: "pending" | "submitted" | "approved" | "rejected" | "cancelled";
  transactionCode?: string; // ระบบกลาง
  pp10No?: string; // ระบบกลาง
  errorCode?: string;
  errorMessage?: string;
  pdfUrl?: string;
  pdfExpiryDate?: string; // วันหมดอายุ PDF
  rdStatus?: string; // สถานะจากกรมสรรพากร
  channel: "WEB" | "LINE";
  oaId?: string;
  liffId?: string;
  created_at: string;
  updated_at: string;
}
