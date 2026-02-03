import { ShortInvoiceData } from "@/types/invoice";

export interface QrParseResult {
  success: boolean;
  data: ShortInvoiceData | null;
  rawUrl: string;
  hasDataParam: boolean;
  encodedData?: string;
  decoded?: string;
  parsedJson?: any;
  error?: string;
  missingFields?: string[];
}

/**
 * Parse QR Code data from URL query parameters
 * Supports Base64 encoded JSON format
 * Returns detailed parsing result for debugging
 */
export function parseQrCodeFromUrl(): QrParseResult {
  const params = new URLSearchParams(window.location.search);
  const rawUrl = window.location.href;
  const hasDataParam = params.has('data');
  
  const result: QrParseResult = {
    success: false,
    data: null,
    rawUrl,
    hasDataParam
  };
  
  if (!hasDataParam) {
    result.error = 'ไม่พบ parameter "data" ใน URL';
    return result;
  }
  
  try {
    const encodedData = params.get('data')!;
    result.encodedData = encodedData;
    
    const decoded = atob(encodedData);
    result.decoded = decoded;
    
    const parsedJson = JSON.parse(decoded);
    result.parsedJson = parsedJson;
    
    // Check missing fields
    const missingFields: string[] = [];
    if (!parsedJson.invNo) missingFields.push('invNo');
    if (!parsedJson.invDate) missingFields.push('invDate');
    if (!parsedJson.amt && parsedJson.amt !== 0) missingFields.push('amt');
    if (!parsedJson.taxId) missingFields.push('taxId');
    if (!parsedJson.brNo) missingFields.push('brNo');
    
    if (missingFields.length > 0) {
      result.missingFields = missingFields;
      result.error = `ข้อมูลไม่ครบ: ไม่พบ ${missingFields.join(', ')}`;
      return result;
    }
    
    // Success
    result.success = true;
    result.data = {
      shortInvoiceNo: parsedJson.invNo,
      invoiceDate: parsedJson.invDate,
      amount: Number(parsedJson.amt),
      posTaxId: parsedJson.taxId,
      branchNo: parsedJson.brNo,
    };
    
    return result;
    
  } catch (error) {
    result.error = error instanceof Error ? error.message : 'เกิดข้อผิดพลาดในการแปลงข้อมูล';
    return result;
  }
}

/**
 * Generate QR Code URL with Base64 encoded JSON
 */
export function generateQrUrl(
  data: ShortInvoiceData,
  baseUrl: string = window.location.origin
): string {
  const payload = {
    invNo: data.shortInvoiceNo,
    invDate: data.invoiceDate,
    amt: data.amount,
    taxId: data.posTaxId,
    brNo: data.branchNo,
  };
  const encoded = btoa(JSON.stringify(payload));
  return `${baseUrl}?data=${encoded}`;
}
