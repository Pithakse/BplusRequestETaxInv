-- ============================================
-- Tax Invoice System - MSSQL Database Schema
-- ============================================
-- Version: 2.2.0
-- Description: Complete database schema for Tax Invoice Management System (MSSQL). Use for reference or fresh install; otherwise run backend migrations 001–009.
-- Updated: 2026-01-31
-- ============================================

-- Create database (run separately if needed)
-- CREATE DATABASE TaxInvoiceDB;
-- GO
-- USE TaxInvoiceDB;
-- GO

-- ============================================
-- Table: pos_stores
-- Description: POS store information
-- ============================================
CREATE TABLE pos_stores (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    pos_tax_id NVARCHAR(13) NOT NULL,
    store_name NVARCHAR(500) NOT NULL,
    invoice_type NVARCHAR(50) NOT NULL DEFAULT 'full_tax_invoice',
    -- Store operation mode:
    --  - tax_only: ออกใบกำกับภาษีปกติเท่านั้น
    --  - tourist_only: ใช้สำหรับ e-VAT refund for tourist เท่านั้น
    --  - both: รองรับทั้งใบกำกับภาษีและ e-VRT
    invoice_mode NVARCHAR(20) NOT NULL DEFAULT 'tax_only'
      CONSTRAINT CHK_pos_stores_invoice_mode CHECK (invoice_mode IN ('tax_only','tourist_only','both')),
    branch_number NVARCHAR(5) NOT NULL DEFAULT '00000',
    branch_name NVARCHAR(500) NOT NULL DEFAULT N'สำนักงานใหญ่',
    address_line NVARCHAR(500) NOT NULL DEFAULT '',
    village_no NVARCHAR(50) NULL,
    road NVARCHAR(200) NULL,
    sub_district NVARCHAR(200) NOT NULL DEFAULT '',
    district NVARCHAR(200) NOT NULL DEFAULT '',
    province NVARCHAR(200) NOT NULL DEFAULT '',
    zip_code NVARCHAR(5) NOT NULL DEFAULT '',
    phone NVARCHAR(50) NOT NULL DEFAULT '',
    email NVARCHAR(255) NOT NULL DEFAULT '',
    support_message NVARCHAR(1000) NOT NULL DEFAULT N'กรณีที่ไม่ได้รับเอกสารใน 24 ชั่วโมง กรุณาติดต่อฝ่ายลูกค้าสัมพันธ์',
    logo_url NVARCHAR(500) NULL,
    terms_and_conditions NVARCHAR(MAX) NULL,
    warranty_policy NVARCHAR(MAX) NULL,
    max_backdate_days INT NOT NULL DEFAULT 1,
    is_active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT UQ_pos_stores_tax_branch UNIQUE (pos_tax_id, branch_number)
);

-- Index for faster lookups
CREATE INDEX IX_pos_stores_tax_id ON pos_stores(pos_tax_id);
CREATE INDEX IX_pos_stores_active ON pos_stores(is_active);

-- ============================================
-- Table: buyer_profiles
-- Description: Buyer information (individual and company)
-- ============================================
CREATE TABLE buyer_profiles (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    entity_type NVARCHAR(20) NOT NULL,
    pos_tax_id NVARCHAR(13) NOT NULL DEFAULT '',
    
    -- Individual fields
    citizen_id NVARCHAR(13) NULL,
    full_name NVARCHAR(500) NULL,
    
    -- Company fields
    company_tax_id NVARCHAR(13) NULL,
    company_name NVARCHAR(500) NULL,
    company_type NVARCHAR(100) NULL,
    branch_number NVARCHAR(5) NULL DEFAULT '00000',
    branch_name NVARCHAR(500) NULL DEFAULT N'สำนักงานใหญ่',
    
    -- Address fields
    address_line NVARCHAR(500) NOT NULL,
    village_no NVARCHAR(50) NULL,
    road NVARCHAR(200) NULL,
    sub_district NVARCHAR(200) NOT NULL,
    district NVARCHAR(200) NOT NULL,
    province NVARCHAR(200) NOT NULL,
    zip_code NVARCHAR(5) NOT NULL,
    
    -- Contact fields
    phone NVARCHAR(50) NOT NULL,
    email NVARCHAR(255) NOT NULL,
    line_user_id NVARCHAR(100) NULL,
    
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    CONSTRAINT CHK_buyer_entity_type CHECK (entity_type IN ('individual', 'company')),
    CONSTRAINT CHK_buyer_individual_required CHECK (
        (entity_type = 'individual' AND citizen_id IS NOT NULL AND full_name IS NOT NULL)
        OR entity_type = 'company'
    ),
    CONSTRAINT CHK_buyer_company_required CHECK (
        (entity_type = 'company' AND company_tax_id IS NOT NULL AND company_name IS NOT NULL)
        OR entity_type = 'individual'
    )
);

-- Indexes for faster searches
CREATE INDEX IX_buyer_profiles_entity_type ON buyer_profiles(entity_type);
CREATE INDEX IX_buyer_profiles_citizen_id ON buyer_profiles(citizen_id) WHERE citizen_id IS NOT NULL;
CREATE INDEX IX_buyer_profiles_company_tax_id ON buyer_profiles(company_tax_id) WHERE company_tax_id IS NOT NULL;
CREATE INDEX IX_buyer_profiles_phone ON buyer_profiles(phone);
CREATE INDEX IX_buyer_profiles_pos_tax_id ON buyer_profiles(pos_tax_id);

-- ============================================
-- Table: invoice_requests
-- Description: Invoice request records
-- ============================================
CREATE TABLE invoice_requests (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    short_invoice_no NVARCHAR(100) NOT NULL,
    invoice_date DATE NOT NULL,
    amount DECIMAL(18,2) NOT NULL DEFAULT 0,
    pos_tax_id NVARCHAR(13) NOT NULL,
    branch_no NVARCHAR(5) NOT NULL DEFAULT '00000',
    buyer_id UNIQUEIDENTIFIER NULL,
    status NVARCHAR(20) NOT NULL DEFAULT 'pending',
    channel NVARCHAR(20) NOT NULL DEFAULT 'WEB',
    oa_id NVARCHAR(100) NULL,
    liff_id NVARCHAR(100) NULL,
    pdf_url NVARCHAR(1000) NULL,
    document_file_path NVARCHAR(500) NULL,
    document_file_name NVARCHAR(255) NULL,
    document_uploaded_at DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    CONSTRAINT FK_invoice_requests_buyer FOREIGN KEY (buyer_id) 
        REFERENCES buyer_profiles(id),
    CONSTRAINT CHK_invoice_status CHECK (status IN ('pending', 'completed', 'cancelled')),
    CONSTRAINT CHK_invoice_channel CHECK (channel IN ('WEB', 'LINE')),
    CONSTRAINT UQ_invoice_short_no UNIQUE (short_invoice_no, pos_tax_id, branch_no)
);

-- Indexes for faster queries
CREATE INDEX IX_invoice_requests_status ON invoice_requests(status);
CREATE INDEX IX_invoice_requests_date ON invoice_requests(invoice_date);
CREATE INDEX IX_invoice_requests_pos_store ON invoice_requests(pos_tax_id, branch_no);
CREATE INDEX IX_invoice_requests_buyer_id ON invoice_requests(buyer_id);
CREATE INDEX IX_invoice_requests_created_at ON invoice_requests(created_at DESC);

-- ============================================
-- Table: invoice_items
-- Description: Line items for each invoice
-- ============================================
CREATE TABLE invoice_items (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    invoice_id UNIQUEIDENTIFIER NOT NULL,
    item_sequence INT NOT NULL DEFAULT 1,
    item_code NVARCHAR(50) NULL,
    item_name NVARCHAR(500) NOT NULL,
    quantity DECIMAL(18,3) NOT NULL DEFAULT 0,
    free_quantity DECIMAL(18,3) NOT NULL DEFAULT 0,
    unit_price DECIMAL(18,2) NOT NULL DEFAULT 0,
    item_discount DECIMAL(18,2) NOT NULL DEFAULT 0,
    line_total DECIMAL(18,2) NOT NULL DEFAULT 0,
    has_vat BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    CONSTRAINT FK_invoice_items_invoice FOREIGN KEY (invoice_id) 
        REFERENCES invoice_requests(id) ON DELETE CASCADE
);

-- Index for faster item lookups
CREATE INDEX IX_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX IX_invoice_items_sequence ON invoice_items(invoice_id, item_sequence);

-- ============================================
-- Table: invoice_summaries
-- Description: Summary calculations for each invoice
-- ============================================
CREATE TABLE invoice_summaries (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    invoice_id UNIQUEIDENTIFIER NOT NULL,
    vatable_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
    non_vatable_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
    subtotal DECIMAL(18,2) NOT NULL DEFAULT 0,
    total_discount DECIMAL(18,2) NOT NULL DEFAULT 0,
    vat_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
    net_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    CONSTRAINT FK_invoice_summaries_invoice FOREIGN KEY (invoice_id) 
        REFERENCES invoice_requests(id) ON DELETE CASCADE,
    CONSTRAINT UQ_invoice_summaries_invoice UNIQUE (invoice_id)
);

-- Index for faster lookups
CREATE INDEX IX_invoice_summaries_invoice_id ON invoice_summaries(invoice_id);

-- ============================================
-- Table: profiles
-- Description: User profiles for authentication
-- ============================================
CREATE TABLE profiles (
    id UNIQUEIDENTIFIER PRIMARY KEY,
    email NVARCHAR(255) NOT NULL,
    full_name NVARCHAR(500) NULL,
    password_hash NVARCHAR(255) NULL,
    email_verified BIT NOT NULL DEFAULT 0,
    verification_token NVARCHAR(255) NULL,
    verification_expires_at DATETIME2 NULL,
    -- Admin approval fields
    is_approved BIT NOT NULL DEFAULT 0,
    approved_by UNIQUEIDENTIFIER NULL,
    approved_at DATETIME2 NULL,
    rejection_reason NVARCHAR(1000) NULL,
    -- Line OA (Messaging API); Line Notify removed
    line_user_id NVARCHAR(255) NULL,
    -- Notify events: JSON array e.g. ["daily_summary_line","daily_summary_sms"]
    notify_events NVARCHAR(MAX) NULL,
    -- Phone for SMS Web Hook notifications
    phone NVARCHAR(50) NULL,
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    updated_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    CONSTRAINT UQ_profiles_email UNIQUE (email),
    CONSTRAINT FK_profiles_approved_by FOREIGN KEY (approved_by) REFERENCES profiles(id)
);

-- ============================================
-- Table: user_roles
-- Description: User roles and permissions
-- ============================================
CREATE TABLE user_roles (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    role NVARCHAR(20) NOT NULL,
    pos_tax_id NVARCHAR(13) NULL,
    created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
    
    CONSTRAINT FK_user_roles_profile FOREIGN KEY (user_id) 
        REFERENCES profiles(id) ON DELETE CASCADE,
    CONSTRAINT CHK_user_role CHECK (role IN ('admin', 'store_owner')),
    CONSTRAINT UQ_user_roles UNIQUE (user_id, role, pos_tax_id)
);

-- Index for role lookups
CREATE INDEX IX_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IX_user_roles_role ON user_roles(role);

-- ============================================
-- Table: tourist_vat_refunds
-- Description: Tourist VAT Refund (e-VRT) requests
-- ============================================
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
    -- Document upload (for requester download)
    document_file_path NVARCHAR(500) NULL,
    document_file_name NVARCHAR(255) NULL,
    document_uploaded_at DATETIME2 NULL,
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

-- Indexes for faster queries
CREATE INDEX IX_tourist_vat_refunds_status ON tourist_vat_refunds(status);
CREATE INDEX IX_tourist_vat_refunds_date ON tourist_vat_refunds(invoice_date);
CREATE INDEX IX_tourist_vat_refunds_pos_store ON tourist_vat_refunds(pos_tax_id, branch_no);
CREATE INDEX IX_tourist_vat_refunds_passport ON tourist_vat_refunds(tourist_passport_no);
CREATE INDEX IX_tourist_vat_refunds_created_at ON tourist_vat_refunds(created_at DESC);

-- ============================================
-- Table: tourist_vat_refund_items
-- Description: Line items for tourist VAT refunds
-- ============================================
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

-- Index for faster item lookups
CREATE INDEX IX_tourist_vat_refund_items_refund_id ON tourist_vat_refund_items(refund_id);
CREATE INDEX IX_tourist_vat_refund_items_sequence ON tourist_vat_refund_items(refund_id, item_sequence);

-- Indexes for admin approval, email verification, Line OA, notify
CREATE INDEX IX_profiles_is_approved ON profiles(is_approved);
CREATE INDEX IX_profiles_email_verified ON profiles(email_verified);
CREATE UNIQUE INDEX IX_profiles_line_user_id ON profiles(line_user_id) WHERE line_user_id IS NOT NULL;

-- ============================================
-- Triggers for updated_at columns
-- ============================================

-- Trigger for pos_stores
GO
CREATE TRIGGER TR_pos_stores_updated_at
ON pos_stores
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE pos_stores
    SET updated_at = GETDATE()
    FROM pos_stores p
    INNER JOIN inserted i ON p.id = i.id;
END;
GO

-- Trigger for buyer_profiles
CREATE TRIGGER TR_buyer_profiles_updated_at
ON buyer_profiles
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE buyer_profiles
    SET updated_at = GETDATE()
    FROM buyer_profiles b
    INNER JOIN inserted i ON b.id = i.id;
END;
GO

-- Trigger for invoice_requests
CREATE TRIGGER TR_invoice_requests_updated_at
ON invoice_requests
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE invoice_requests
    SET updated_at = GETDATE()
    FROM invoice_requests ir
    INNER JOIN inserted i ON ir.id = i.id;
END;
GO

-- Trigger for invoice_items
CREATE TRIGGER TR_invoice_items_updated_at
ON invoice_items
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE invoice_items
    SET updated_at = GETDATE()
    FROM invoice_items ii
    INNER JOIN inserted i ON ii.id = i.id;
END;
GO

-- Trigger for invoice_summaries
CREATE TRIGGER TR_invoice_summaries_updated_at
ON invoice_summaries
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE invoice_summaries
    SET updated_at = GETDATE()
    FROM invoice_summaries iss
    INNER JOIN inserted i ON iss.id = i.id;
END;
GO

-- Trigger for profiles
CREATE TRIGGER TR_profiles_updated_at
ON profiles
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE profiles
    SET updated_at = GETDATE()
    FROM profiles p
    INNER JOIN inserted i ON p.id = i.id;
END;
GO

-- ============================================
-- Helper Functions
-- ============================================

-- Function to validate invoice date (yesterday or today only)
GO
CREATE FUNCTION dbo.fn_validate_invoice_date(@invoice_date DATE)
RETURNS BIT
AS
BEGIN
    DECLARE @result BIT = 0;
    
    IF @invoice_date >= DATEADD(day, -1, CAST(GETDATE() AS DATE)) 
       AND @invoice_date <= CAST(GETDATE() AS DATE)
    BEGIN
        SET @result = 1;
    END
    
    RETURN @result;
END;
GO

-- Function to get user's POS tax ID
CREATE FUNCTION dbo.fn_get_user_pos_tax_id(@user_id UNIQUEIDENTIFIER)
RETURNS NVARCHAR(13)
AS
BEGIN
    DECLARE @pos_tax_id NVARCHAR(13);
    
    SELECT TOP 1 @pos_tax_id = pos_tax_id
    FROM user_roles
    WHERE user_id = @user_id;
    
    RETURN @pos_tax_id;
END;
GO

-- Function to check if user has role
CREATE FUNCTION dbo.fn_has_role(@user_id UNIQUEIDENTIFIER, @role NVARCHAR(20))
RETURNS BIT
AS
BEGIN
    DECLARE @result BIT = 0;
    
    IF EXISTS (
        SELECT 1
        FROM user_roles
        WHERE user_id = @user_id AND role = @role
    )
    BEGIN
        SET @result = 1;
    END
    
    RETURN @result;
END;
GO

-- ============================================
-- Sample Data (Optional)
-- ============================================

-- Insert sample POS store
-- INSERT INTO pos_stores (pos_tax_id, store_name, branch_number, branch_name, address_line, sub_district, district, province, zip_code, phone, email)
-- VALUES ('0123456789012', N'ร้านค้าตัวอย่าง', '00000', N'สำนักงานใหญ่', N'123 ถนนตัวอย่าง', N'บางนา', N'บางนา', N'กรุงเทพมหานคร', '10260', '02-1234567', 'info@example.com');

-- ============================================
-- Views for Reporting
-- ============================================

-- View: Invoice requests with buyer information
GO
CREATE VIEW vw_invoice_requests_with_buyer AS
SELECT 
    ir.id,
    ir.short_invoice_no,
    ir.invoice_date,
    ir.amount,
    ir.pos_tax_id,
    ir.branch_no,
    ir.status,
    ir.channel,
    ir.created_at,
    ir.updated_at,
    bp.entity_type,
    bp.full_name AS buyer_name,
    bp.company_name AS buyer_company,
    bp.phone AS buyer_phone,
    bp.email AS buyer_email,
    ps.store_name
FROM invoice_requests ir
LEFT JOIN buyer_profiles bp ON ir.buyer_id = bp.id
LEFT JOIN pos_stores ps ON ir.pos_tax_id = ps.pos_tax_id AND ir.branch_no = ps.branch_number;
GO

-- View: Invoice summary report
CREATE VIEW vw_invoice_summary_report AS
SELECT 
    ir.pos_tax_id,
    ir.branch_no,
    ps.store_name,
    COUNT(*) AS total_requests,
    SUM(CASE WHEN ir.status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
    SUM(CASE WHEN ir.status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
    SUM(CASE WHEN ir.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
    SUM(ir.amount) AS total_amount,
    MIN(ir.created_at) AS first_request_date,
    MAX(ir.created_at) AS last_request_date
FROM invoice_requests ir
LEFT JOIN pos_stores ps ON ir.pos_tax_id = ps.pos_tax_id AND ir.branch_no = ps.branch_number
GROUP BY ir.pos_tax_id, ir.branch_no, ps.store_name;
GO

-- ============================================
-- Stored Procedures
-- ============================================

-- Procedure: Check if short invoice exists
GO
CREATE PROCEDURE sp_check_short_invoice_exists
    @short_invoice_no NVARCHAR(100),
    @pos_tax_id NVARCHAR(13),
    @branch_no NVARCHAR(5)
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT CASE WHEN EXISTS (
        SELECT 1
        FROM invoice_requests
        WHERE short_invoice_no = @short_invoice_no
          AND pos_tax_id = @pos_tax_id
          AND branch_no = @branch_no
    ) THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT) END AS [exists];
END;
GO

-- Procedure: Get invoice requests with filters
CREATE PROCEDURE sp_get_invoice_requests
    @pos_tax_id NVARCHAR(13) = NULL,
    @branch_no NVARCHAR(5) = NULL,
    @status NVARCHAR(20) = NULL,
    @start_date DATE = NULL,
    @end_date DATE = NULL,
    @buyer_tax_id NVARCHAR(13) = NULL,
    @page INT = 1,
    @page_size INT = 50
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @offset INT = (@page - 1) * @page_size;
    
    SELECT 
        ir.*,
        bp.entity_type,
        bp.full_name AS buyer_name,
        bp.company_name AS buyer_company,
        bp.citizen_id AS buyer_citizen_id,
        bp.company_tax_id AS buyer_company_tax_id,
        ps.store_name,
        ps.branch_name
    FROM invoice_requests ir
    LEFT JOIN buyer_profiles bp ON ir.buyer_id = bp.id
    LEFT JOIN pos_stores ps ON ir.pos_tax_id = ps.pos_tax_id AND ir.branch_no = ps.branch_number
    WHERE (@pos_tax_id IS NULL OR ir.pos_tax_id = @pos_tax_id)
      AND (@branch_no IS NULL OR ir.branch_no = @branch_no)
      AND (@status IS NULL OR ir.status = @status)
      AND (@start_date IS NULL OR ir.invoice_date >= @start_date)
      AND (@end_date IS NULL OR ir.invoice_date <= @end_date)
      AND (@buyer_tax_id IS NULL OR bp.citizen_id = @buyer_tax_id OR bp.company_tax_id = @buyer_tax_id)
    ORDER BY ir.created_at DESC
    OFFSET @offset ROWS
    FETCH NEXT @page_size ROWS ONLY;
END;
GO

-- Procedure: Get POS store summary (Total Mode)
CREATE PROCEDURE sp_get_pos_store_summary
    @pos_tax_id NVARCHAR(13) = NULL,
    @branch_no NVARCHAR(5) = NULL,
    @start_date DATE = NULL,
    @end_date DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT 
        ps.pos_tax_id,
        ps.store_name,
        ps.branch_number,
        ps.branch_name,
        COUNT(ir.id) AS total_invoices,
        ISNULL(SUM(ir.amount), 0) AS total_amount,
        COUNT(DISTINCT ir.buyer_id) AS total_unique_buyers,
        COUNT(CASE WHEN ir.status = 'pending' THEN 1 END) AS pending_count,
        COUNT(CASE WHEN ir.status = 'completed' THEN 1 END) AS completed_count,
        COUNT(CASE WHEN ir.status = 'cancelled' THEN 1 END) AS cancelled_count
    FROM pos_stores ps
    LEFT JOIN invoice_requests ir 
        ON ps.pos_tax_id = ir.pos_tax_id 
        AND ps.branch_number = ir.branch_no
        AND (@start_date IS NULL OR ir.invoice_date >= @start_date)
        AND (@end_date IS NULL OR ir.invoice_date <= @end_date)
    WHERE (@pos_tax_id IS NULL OR ps.pos_tax_id = @pos_tax_id)
      AND (@branch_no IS NULL OR ps.branch_number = @branch_no)
      AND ps.is_active = 1
    GROUP BY ps.pos_tax_id, ps.store_name, ps.branch_number, ps.branch_name
    ORDER BY ps.store_name, ps.branch_number;
END;
GO

-- Procedure: Get POS store summary (Daily Mode)
CREATE PROCEDURE sp_get_pos_store_summary_daily
    @pos_tax_id NVARCHAR(13) = NULL,
    @branch_no NVARCHAR(5) = NULL,
    @start_date DATE = NULL,
    @end_date DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT 
        ir.invoice_date AS summary_date,
        ps.pos_tax_id,
        ps.store_name,
        ps.branch_number,
        ps.branch_name,
        COUNT(ir.id) AS total_invoices,
        ISNULL(SUM(ir.amount), 0) AS total_amount,
        COUNT(DISTINCT ir.buyer_id) AS total_unique_buyers,
        COUNT(CASE WHEN ir.status = 'pending' THEN 1 END) AS pending_count,
        COUNT(CASE WHEN ir.status = 'completed' THEN 1 END) AS completed_count,
        COUNT(CASE WHEN ir.status = 'cancelled' THEN 1 END) AS cancelled_count
    FROM invoice_requests ir
    INNER JOIN pos_stores ps 
        ON ir.pos_tax_id = ps.pos_tax_id 
        AND ir.branch_no = ps.branch_number
    WHERE (@pos_tax_id IS NULL OR ir.pos_tax_id = @pos_tax_id)
      AND (@branch_no IS NULL OR ir.branch_no = @branch_no)
      AND (@start_date IS NULL OR ir.invoice_date >= @start_date)
      AND (@end_date IS NULL OR ir.invoice_date <= @end_date)
      AND ps.is_active = 1
    GROUP BY ir.invoice_date, ps.pos_tax_id, ps.store_name, ps.branch_number, ps.branch_name
    ORDER BY ir.invoice_date DESC, ps.store_name, ps.branch_number;
END;
GO

-- ============================================
-- End of Schema
-- ============================================
