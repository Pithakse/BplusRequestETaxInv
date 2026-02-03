-- ============================================
-- Migration: Add invoice_mode to pos_stores
-- Description: Classify store operation mode
-- ============================================

IF COL_LENGTH('pos_stores', 'invoice_mode') IS NULL
BEGIN
    ALTER TABLE pos_stores
    ADD invoice_mode NVARCHAR(20) NOT NULL 
        CONSTRAINT CHK_pos_stores_invoice_mode CHECK (invoice_mode IN ('tax_only','tourist_only','both'))
        DEFAULT 'tax_only';

    -- Initialize existing rows as tax_only (ใบกำกับภาษีอย่างเดียว)
    UPDATE pos_stores
    SET invoice_mode = 'tax_only'
    WHERE invoice_mode IS NULL;
END;

