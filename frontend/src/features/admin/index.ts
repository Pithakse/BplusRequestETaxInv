// Admin feature barrel - logical grouping for admin-related modules

// Pages
export { default as AdminPage } from "@/pages/Admin";
export { default as AdminSetupPage } from "@/pages/AdminSetup";

// Services
export * from "@/services/admin.service";
export * from "@/services/pos-store.service";

// Admin UI components
export * from "@/components/StoreDialog";
export * from "@/components/ItemEditDialog";
export * from "@/components/SummaryEditDialog";
export * from "@/components/InvoiceReportCard";
export { default as InvoiceDashboard } from "@/components/InvoiceDashboard";

