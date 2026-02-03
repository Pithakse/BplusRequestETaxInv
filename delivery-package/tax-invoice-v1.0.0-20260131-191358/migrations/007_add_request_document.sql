-- Migration: Add columns for uploaded delivery document (เอกสารที่จัดส่งให้ผู้ขอ) for download
-- Used when external program prepares document and uploads; requester can download if email was not received

-- invoice_requests: document from external program for requester download
IF COL_LENGTH('invoice_requests', 'document_file_path') IS NULL
BEGIN
  ALTER TABLE invoice_requests ADD document_file_path NVARCHAR(500) NULL;
END
IF COL_LENGTH('invoice_requests', 'document_file_name') IS NULL
BEGIN
  ALTER TABLE invoice_requests ADD document_file_name NVARCHAR(255) NULL;
END
IF COL_LENGTH('invoice_requests', 'document_uploaded_at') IS NULL
BEGIN
  ALTER TABLE invoice_requests ADD document_uploaded_at DATETIME2 NULL;
END

-- tourist_vat_refunds: same
IF COL_LENGTH('tourist_vat_refunds', 'document_file_path') IS NULL
BEGIN
  ALTER TABLE tourist_vat_refunds ADD document_file_path NVARCHAR(500) NULL;
END
IF COL_LENGTH('tourist_vat_refunds', 'document_file_name') IS NULL
BEGIN
  ALTER TABLE tourist_vat_refunds ADD document_file_name NVARCHAR(255) NULL;
END
IF COL_LENGTH('tourist_vat_refunds', 'document_uploaded_at') IS NULL
BEGIN
  ALTER TABLE tourist_vat_refunds ADD document_uploaded_at DATETIME2 NULL;
END

PRINT '007_add_request_document: document columns added to invoice_requests and tourist_vat_refunds';
