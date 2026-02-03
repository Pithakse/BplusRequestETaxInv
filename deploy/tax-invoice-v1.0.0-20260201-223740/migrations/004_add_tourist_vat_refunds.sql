-- ============================================
-- Migration: Add Tourist VAT Refund (e-VRT) Tables
-- Version: 2.2.0
-- Description: Add tables for tourist VAT refund functionality
-- ============================================

-- Create tourist_vat_refunds table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='tourist_vat_refunds' AND xtype='U')
CREATE TABLE tourist_vat_refunds (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    short_invoice_no NVARCHAR(100) NOT NULL,
    invoice_date DATE NOT NULL,
    invoice_no NVARCHAR(100) NOT NULL, -- เลขที่ใบกำกับภาษี
    pos_tax_id NVARCHAR(13) NOT NULL,
    branch_no NVARCHAR(5) NOT NULL DEFAULT '00000',
    -- Tourist information
    tourist_first_name NVARCHAR(255) NOT NULL,
    tourist_last_name NVARCHAR(255) NOT NULL,
    tourist_country NVARCHAR(100) NOT NULL,
    tourist_passport_no NVARCHAR(50) NOT NULL,
    tourist_passport_expiry_date DATE NULL,
    tourist_entry_date DATE NULL,
    tourist_exit_date DATE NULL,
    tourist_email NVARCHAR(255) NULL,
    -- Invoice totals
    total_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
    -- Status and tracking
    status NVARCHAR(20) NOT NULL DEFAULT 'pending',
    transaction_code NVARCHAR(100) NULL, -- ระบบกลาง
    pp10_no NVARCHAR(100) NULL, -- ระบบกลาง
    error_code NVARCHAR(50) NULL,
    error_message NVARCHAR(1000) NULL,
    pdf_url NVARCHAR(1000) NULL,
    pdf_expiry_date DATETIME2 NULL, -- วันหมดอายุ PDF
    rd_status NVARCHAR(50) NULL, -- สถานะจากกรมสรรพากร
    -- Channel information
    channel NVARCHAR(20) NOT NULL DEFAULT 'WEB',
    oa_id NVARCHAR(100) NULL,
    liff_id NVARCHAR(100) NULL,
    -- Timestamps
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    CONSTRAINT CHK_tourist_vat_refund_status CHECK (status IN ('pending', 'submitted', 'approved', 'rejected', 'cancelled')),
    CONSTRAINT CHK_tourist_vat_refund_channel CHECK (channel IN ('WEB', 'LINE')),
    CONSTRAINT UQ_tourist_vat_refund_invoice UNIQUE (short_invoice_no, pos_tax_id, branch_no)
);

-- Create tourist_vat_refund_items table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='tourist_vat_refund_items' AND xtype='U')
CREATE TABLE tourist_vat_refund_items (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    refund_id UNIQUEIDENTIFIER NOT NULL,
    item_sequence INT NOT NULL DEFAULT 1,
    item_code NVARCHAR(50) NULL,
    item_name NVARCHAR(500) NOT NULL,
    quantity DECIMAL(18,3) NOT NULL DEFAULT 0,
    unit_price DECIMAL(18,2) NOT NULL DEFAULT 0,
    discount DECIMAL(18,2) NOT NULL DEFAULT 0,
    vat_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
    luxury_flag BIT NOT NULL DEFAULT 0, -- สินค้าฟุ่มเฟือย
    pos_number NVARCHAR(50) NULL, -- เลขที่ POS
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    CONSTRAINT FK_tourist_vat_refund_items_refund FOREIGN KEY (refund_id) 
        REFERENCES tourist_vat_refunds(id) ON DELETE CASCADE
);

-- Create indexes
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name='IX_tourist_vat_refunds_status')
CREATE INDEX IX_tourist_vat_refunds_status ON tourist_vat_refunds(status);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name='IX_tourist_vat_refunds_date')
CREATE INDEX IX_tourist_vat_refunds_date ON tourist_vat_refunds(invoice_date);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name='IX_tourist_vat_refunds_pos_store')
CREATE INDEX IX_tourist_vat_refunds_pos_store ON tourist_vat_refunds(pos_tax_id, branch_no);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name='IX_tourist_vat_refunds_passport')
CREATE INDEX IX_tourist_vat_refunds_passport ON tourist_vat_refunds(tourist_passport_no);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name='IX_tourist_vat_refunds_created_at')
CREATE INDEX IX_tourist_vat_refunds_created_at ON tourist_vat_refunds(created_at DESC);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name='IX_tourist_vat_refund_items_refund_id')
CREATE INDEX IX_tourist_vat_refund_items_refund_id ON tourist_vat_refund_items(refund_id);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name='IX_tourist_vat_refund_items_sequence')
CREATE INDEX IX_tourist_vat_refund_items_sequence ON tourist_vat_refund_items(refund_id, item_sequence);

-- Create trigger for updated_at
GO
IF NOT EXISTS (SELECT * FROM sys.triggers WHERE name='TR_tourist_vat_refunds_updated_at')
BEGIN
    EXEC('
    CREATE TRIGGER TR_tourist_vat_refunds_updated_at
    ON tourist_vat_refunds
    AFTER UPDATE
    AS
    BEGIN
        SET NOCOUNT ON;
        UPDATE tourist_vat_refunds
        SET updated_at = GETDATE()
        FROM tourist_vat_refunds t
        INNER JOIN inserted i ON t.id = i.id;
    END;
    ');
END;
GO

IF NOT EXISTS (SELECT * FROM sys.triggers WHERE name='TR_tourist_vat_refund_items_updated_at')
BEGIN
    EXEC('
    CREATE TRIGGER TR_tourist_vat_refund_items_updated_at
    ON tourist_vat_refund_items
    AFTER UPDATE
    AS
    BEGIN
        SET NOCOUNT ON;
        UPDATE tourist_vat_refund_items
        SET updated_at = GETDATE()
        FROM tourist_vat_refund_items t
        INNER JOIN inserted i ON t.id = i.id;
    END;
    ');
END;
GO
