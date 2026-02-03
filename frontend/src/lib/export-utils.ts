import { format } from "date-fns";
import { th } from "date-fns/locale";
import type { FormattedInvoiceRequest } from "./invoice-helpers";

export interface ExportColumn {
  key: string;
  header: string;
  headerEN: string;
}

export const INVOICE_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "shortInvoiceNo", header: "เลขที่ใบกำกับ", headerEN: "Invoice No" },
  { key: "invoiceDate", header: "วันที่ใบกำกับ", headerEN: "Invoice Date" },
  { key: "createdAt", header: "วันที่ส่งคำขอ", headerEN: "Request Date" },
  { key: "status", header: "สถานะ", headerEN: "Status" },
  { key: "amount", header: "ยอดเงิน", headerEN: "Amount" },
  { key: "entityType", header: "ประเภทผู้ซื้อ", headerEN: "Buyer Type" },
  { key: "buyerDisplayName", header: "ชื่อผู้ซื้อ", headerEN: "Buyer Name" },
  { key: "buyerTaxId", header: "เลขผู้เสียภาษี", headerEN: "Tax ID" },
  { key: "formattedBuyerAddress", header: "ที่อยู่ผู้ซื้อ", headerEN: "Buyer Address" },
  { key: "phone", header: "เบอร์โทร", headerEN: "Phone" },
  { key: "email", header: "อีเมล", headerEN: "Email" },
  { key: "storeName", header: "ร้านค้า", headerEN: "Store" },
  { key: "posTaxId", header: "เลขผู้เสียภาษีร้านค้า", headerEN: "Store Tax ID" },
];

const STATUS_MAP: Record<string, string> = {
  pending: "รอดำเนินการ",
  completed: "เสร็จสิ้น",
  failed: "ล้มเหลว",
  cancelled: "ยกเลิก",
};

const ENTITY_TYPE_MAP: Record<string, string> = {
  individual: "บุคคลธรรมดา",
  company: "นิติบุคคล",
};

/**
 * Format date for export
 */
function formatExportDate(dateString: string | null | undefined): string {
  if (!dateString) return "-";
  try {
    return format(new Date(dateString), "dd/MM/yyyy", { locale: th });
  } catch {
    return dateString;
  }
}

/**
 * Format datetime for export
 */
function formatExportDateTime(dateString: string | null | undefined): string {
  if (!dateString) return "-";
  try {
    return format(new Date(dateString), "dd/MM/yyyy HH:mm", { locale: th });
  } catch {
    return dateString;
  }
}

/**
 * Format amount for export (with comma separator)
 */
function formatExportAmount(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "0.00";
  return amount.toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Generate export data from invoice requests
 */
export function generateExportData(
  requests: FormattedInvoiceRequest[],
  columns: ExportColumn[] = INVOICE_EXPORT_COLUMNS
): Record<string, string>[] {
  return requests.map((request) => {
    const row: Record<string, string> = {};

    columns.forEach((col) => {
      switch (col.key) {
        case "invoiceDate":
          row[col.header] = formatExportDate(request.invoiceDate);
          break;
        case "createdAt":
          row[col.header] = formatExportDateTime(request.createdAt);
          break;
        case "status":
          row[col.header] = STATUS_MAP[request.status] || request.status;
          break;
        case "amount":
          row[col.header] = formatExportAmount(request.amount);
          break;
        case "entityType":
          row[col.header] = ENTITY_TYPE_MAP[request.buyer?.entityType || ""] || "-";
          break;
        case "phone":
          row[col.header] = request.buyer?.phone || "-";
          break;
        case "email":
          row[col.header] = request.buyer?.email || "-";
          break;
        default:
          row[col.header] = String((request as any)[col.key] ?? "-");
      }
    });

    return row;
  });
}

/**
 * Escape CSV field (handle commas, quotes, newlines)
 */
function escapeCSVField(field: string): string {
  if (field.includes(",") || field.includes('"') || field.includes("\n")) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

/**
 * Export data to CSV file (with UTF-8 BOM for Thai support)
 */
export function exportToCSV(
  data: Record<string, string>[],
  filename: string = "invoice-requests"
): void {
  if (data.length === 0) {
    console.warn("No data to export");
    return;
  }

  // Get headers from first row
  const headers = Object.keys(data[0]);

  // Build CSV content
  const csvContent = [
    headers.map(escapeCSVField).join(","),
    ...data.map((row) =>
      headers.map((header) => escapeCSVField(row[header] || "")).join(",")
    ),
  ].join("\n");

  // Add UTF-8 BOM for Thai character support in Excel
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });

  // Create download link
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute(
    "download",
    `${filename}_${format(new Date(), "yyyyMMdd_HHmmss")}.csv`
  );
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export invoice requests to CSV
 */
export function exportInvoiceRequestsToCSV(
  requests: FormattedInvoiceRequest[],
  filename: string = "invoice-requests"
): void {
  const exportData = generateExportData(requests);
  exportToCSV(exportData, filename);
}

// ==================== TOURIST VAT REFUND EXPORT ====================

export const TOURIST_VAT_REFUND_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "shortInvoiceNo", header: "เลขที่ใบกำกับย่อ", headerEN: "Short Invoice No" },
  { key: "invoiceNo", header: "เลขที่ใบกำกับ", headerEN: "Invoice No" },
  { key: "invoiceDate", header: "วันที่ใบกำกับ", headerEN: "Invoice Date" },
  { key: "createdAt", header: "วันที่ส่งคำขอ", headerEN: "Request Date" },
  { key: "status", header: "สถานะ", headerEN: "Status" },
  { key: "totalAmount", header: "ยอดรวม", headerEN: "Total Amount" },
  { key: "touristFirstName", header: "ชื่อนักท่องเที่ยว", headerEN: "Tourist First Name" },
  { key: "touristLastName", header: "นามสกุลนักท่องเที่ยว", headerEN: "Tourist Last Name" },
  { key: "passportNo", header: "หมายเลข Passport", headerEN: "Passport No" },
  { key: "country", header: "ประเทศ", headerEN: "Country" },
  { key: "touristEmail", header: "อีเมลนักท่องเที่ยว", headerEN: "Tourist Email" },
  { key: "entryDate", header: "วันเข้าไทย", headerEN: "Entry Date" },
  { key: "exitDate", header: "วันออกไทย", headerEN: "Exit Date" },
  { key: "storeName", header: "ร้านค้า", headerEN: "Store" },
  { key: "posTaxId", header: "เลขผู้เสียภาษีร้านค้า", headerEN: "Store Tax ID" },
  { key: "branchNo", header: "สาขา", headerEN: "Branch" },
  { key: "transactionCode", header: "Transaction Code", headerEN: "Transaction Code" },
  { key: "pp10No", header: "PP10 No", headerEN: "PP10 No" },
  { key: "rdStatus", header: "สถานะจากกรมสรรพากร", headerEN: "RD Status" },
];

const TOURIST_STATUS_MAP: Record<string, string> = {
  pending: "รอดำเนินการ",
  submitted: "ส่งแล้ว",
  approved: "อนุมัติ",
  rejected: "ปฏิเสธ",
  cancelled: "ยกเลิก",
};

/**
 * Generate export data from tourist VAT refunds
 */
export function generateTouristVatRefundExportData(
  refunds: any[],
  columns: ExportColumn[] = TOURIST_VAT_REFUND_EXPORT_COLUMNS
): Record<string, string>[] {
  return refunds.map((refund) => {
    const row: Record<string, string> = {};

    columns.forEach((col) => {
      switch (col.key) {
        case "invoiceDate":
          row[col.header] = formatExportDate(refund.invoiceDate);
          break;
        case "createdAt":
          row[col.header] = formatExportDateTime(refund.createdAt);
          break;
        case "status":
          row[col.header] = TOURIST_STATUS_MAP[refund.status] || refund.status;
          break;
        case "totalAmount":
          row[col.header] = formatExportAmount(refund.totalAmount);
          break;
        case "touristFirstName":
          row[col.header] = refund.tourist?.firstName || "-";
          break;
        case "touristLastName":
          row[col.header] = refund.tourist?.lastName || "-";
          break;
        case "passportNo":
          row[col.header] = refund.tourist?.passportNo || "-";
          break;
        case "country":
          row[col.header] = refund.tourist?.country || "-";
          break;
        case "touristEmail":
          row[col.header] = refund.tourist?.email || "-";
          break;
        case "entryDate":
          row[col.header] = formatExportDate(refund.tourist?.entryDate);
          break;
        case "exitDate":
          row[col.header] = formatExportDate(refund.tourist?.exitDate);
          break;
        case "storeName":
          row[col.header] = refund.store?.storeName || "-";
          break;
        case "posTaxId":
          row[col.header] = refund.posTaxId || "-";
          break;
        case "branchNo":
          row[col.header] = refund.branchNo || "-";
          break;
        case "transactionCode":
          row[col.header] = refund.transactionCode || "-";
          break;
        case "pp10No":
          row[col.header] = refund.pp10No || "-";
          break;
        case "rdStatus":
          row[col.header] = refund.rdStatus || "-";
          break;
        default:
          row[col.header] = String((refund as any)[col.key] ?? "-");
      }
    });

    return row;
  });
}

/**
 * Export tourist VAT refunds to CSV
 */
export function exportTouristVatRefundsToCSV(
  refunds: any[],
  filename: string = "tourist-vat-refunds"
): void {
  const exportData = generateTouristVatRefundExportData(refunds);
  exportToCSV(exportData, filename);
}
