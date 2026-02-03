import type { BuyerData } from "@/types/invoice";

export interface FormattedInvoiceRequest {
  id: string;
  shortInvoiceNo: string;
  invoiceDate: string;
  createdAt: string;
  status: string;
  amount: number;
  posTaxId: string;
  branchNo: string;
  buyerId: string | null;
  buyer: BuyerData | null;
  formattedBuyerAddress: string;
  buyerDisplayName: string;
  buyerTaxId: string;
  storeName?: string;
  formattedStoreAddress?: string;
}

export interface StoreAddress {
  addressLine: string;
  villageNo?: string | null;
  road?: string | null;
  subDistrict: string;
  district: string;
  province: string;
  zipCode: string;
}

/**
 * Format buyer address to a complete Thai address string
 */
export function formatBuyerAddress(buyer: BuyerData | null): string {
  if (!buyer) return "-";

  const parts: string[] = [];

  if (buyer.addressLine) parts.push(buyer.addressLine);
  if (buyer.villageNo) parts.push(`หมู่ ${buyer.villageNo}`);
  if (buyer.road) parts.push(`ถ.${buyer.road}`);
  if (buyer.subDistrict) parts.push(`ต.${buyer.subDistrict}`);
  if (buyer.district) parts.push(`อ.${buyer.district}`);
  if (buyer.province) parts.push(`จ.${buyer.province}`);
  if (buyer.zipCode) parts.push(buyer.zipCode);

  return parts.join(" ") || "-";
}

/**
 * Format store address to a complete Thai address string
 */
export function formatStoreAddress(store: StoreAddress | null): string {
  if (!store) return "-";

  const parts: string[] = [];

  if (store.addressLine) parts.push(store.addressLine);
  if (store.villageNo) parts.push(`หมู่ ${store.villageNo}`);
  if (store.road) parts.push(`ถ.${store.road}`);
  if (store.subDistrict) parts.push(`ต.${store.subDistrict}`);
  if (store.district) parts.push(`อ.${store.district}`);
  if (store.province) parts.push(`จ.${store.province}`);
  if (store.zipCode) parts.push(store.zipCode);

  return parts.join(" ") || "-";
}

/**
 * Get buyer display name based on entity type
 */
export function getBuyerDisplayName(buyer: BuyerData | null): string {
  if (!buyer) return "-";

  if (buyer.entityType === "individual") {
    return buyer.fullName || "-";
  } else {
    // Company
    let name = buyer.companyName || "-";
    if (buyer.branchName && buyer.branchNumber) {
      name += ` (${buyer.branchName} - สาขา ${buyer.branchNumber})`;
    } else if (buyer.branchNumber) {
      name += ` (สาขา ${buyer.branchNumber})`;
    }
    return name;
  }
}

/**
 * Get buyer tax ID based on entity type
 */
export function getBuyerTaxId(buyer: BuyerData | null): string {
  if (!buyer) return "-";

  if (buyer.entityType === "individual") {
    return buyer.citizenId || "-";
  } else {
    return buyer.companyTaxId || "-";
  }
}

// NOTE: Mapping from raw DB record → BuyerData is handled inside each data adapter
// (e.g. APIAdapter) to keep this helper file UI-focused.
