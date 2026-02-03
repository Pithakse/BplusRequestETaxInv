-- Tax Invoice System - MSSQL Database Schema
-- Run this script to create all required tables

-- Create profiles table (users)
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='profiles' AND xtype='U')
CREATE TABLE profiles (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    email NVARCHAR(255) NOT NULL UNIQUE,
    full_name NVARCHAR(255),
    password_hash NVARCHAR(255) NOT NULL,
    email_verified BIT NOT NULL DEFAULT 0,
    verification_token NVARCHAR(255) NULL,
    verification_expires_at DATETIME2 NULL,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- Create user_roles table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='user_roles' AND xtype='U')
CREATE TABLE user_roles (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    user_id UNIQUEIDENTIFIER NOT NULL,
    role NVARCHAR(50) NOT NULL CHECK (role IN ('admin', 'store_owner')),
    pos_tax_id NVARCHAR(13),
    created_at DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
    CONSTRAINT UQ_user_role UNIQUE (user_id, role)
);

-- Create pos_stores table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='pos_stores' AND xtype='U')
CREATE TABLE pos_stores (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    pos_tax_id NVARCHAR(13) NOT NULL,
    store_name NVARCHAR(255) NOT NULL,
    branch_number NVARCHAR(5) NOT NULL DEFAULT '00000',
    branch_name NVARCHAR(255) DEFAULT N'สำนักงานใหญ่',
    address_line NVARCHAR(500) NOT NULL,
    village_no NVARCHAR(50),
    road NVARCHAR(255),
    sub_district NVARCHAR(255) NOT NULL,
    district NVARCHAR(255) NOT NULL,
    province NVARCHAR(255) NOT NULL,
    zip_code NVARCHAR(5) NOT NULL,
    phone NVARCHAR(50) NOT NULL,
    email NVARCHAR(255) NOT NULL,
    support_message NVARCHAR(500) DEFAULT N'กรณีที่ไม่ได้รับเอกสารใน 24 ชั่วโมง กรุณาติดต่อฝ่ายลูกค้าสัมพันธ์',
    invoice_type NVARCHAR(50) DEFAULT 'full_tax_invoice',
    -- Store operation mode:
    --  - tax_only: ออกใบกำกับภาษีอย่างเดียว
    --  - tourist_only: ใช้สำหรับ e-VAT refund for tourist อย่างเดียว
    --  - both: รองรับทั้งใบกำกับภาษีและ e-VRT
    invoice_mode NVARCHAR(20) NOT NULL 
      CONSTRAINT CHK_pos_stores_invoice_mode CHECK (invoice_mode IN ('tax_only','tourist_only','both'))
      DEFAULT 'tax_only',
    logo_url NVARCHAR(500),
    terms_and_conditions NVARCHAR(MAX),
    warranty_policy NVARCHAR(MAX),
    max_backdate_days INT DEFAULT 1 CHECK (max_backdate_days >= 0 AND max_backdate_days <= 365),
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT UQ_store_branch UNIQUE (pos_tax_id, branch_number)
);

-- Create buyer_profiles table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='buyer_profiles' AND xtype='U')
CREATE TABLE buyer_profiles (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    entity_type NVARCHAR(20) NOT NULL CHECK (entity_type IN ('individual', 'company')),
    pos_tax_id NVARCHAR(13) NOT NULL,
    -- Individual fields
    full_name NVARCHAR(255),
    citizen_id NVARCHAR(13),
    -- Company fields
    company_type NVARCHAR(100),
    company_name NVARCHAR(255),
    company_tax_id NVARCHAR(13),
    branch_number NVARCHAR(5) DEFAULT '00000',
    branch_name NVARCHAR(255) DEFAULT N'สำนักงานใหญ่',
    -- Address fields
    address_line NVARCHAR(500) NOT NULL,
    village_no NVARCHAR(50),
    road NVARCHAR(255),
    sub_district NVARCHAR(255) NOT NULL,
    district NVARCHAR(255) NOT NULL,
    province NVARCHAR(255) NOT NULL,
    zip_code NVARCHAR(5) NOT NULL,
    -- Contact fields
    phone NVARCHAR(50) NOT NULL,
    email NVARCHAR(255) NOT NULL,
    line_user_id NVARCHAR(255),
    -- Timestamps
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);

-- Create invoice_requests table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='invoice_requests' AND xtype='U')
CREATE TABLE invoice_requests (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    short_invoice_no NVARCHAR(100) NOT NULL,
    invoice_date DATE NOT NULL,
    amount DECIMAL(18, 2) NOT NULL DEFAULT 0,
    pos_tax_id NVARCHAR(13) NOT NULL,
    branch_no NVARCHAR(5) NOT NULL DEFAULT '00000',
    buyer_id UNIQUEIDENTIFIER,
    status NVARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    channel NVARCHAR(20) DEFAULT 'WEB',
    oa_id NVARCHAR(255),
    liff_id NVARCHAR(255),
    pdf_url NVARCHAR(500),
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id),
    CONSTRAINT UQ_invoice_store_branch UNIQUE (short_invoice_no, pos_tax_id, branch_no)
);

-- Create invoice_items table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='invoice_items' AND xtype='U')
CREATE TABLE invoice_items (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    invoice_id UNIQUEIDENTIFIER NOT NULL,
    item_sequence INT NOT NULL DEFAULT 1,
    item_code NVARCHAR(100),
    item_name NVARCHAR(500) NOT NULL,
    quantity DECIMAL(18, 4) NOT NULL DEFAULT 0,
    unit_price DECIMAL(18, 4) NOT NULL DEFAULT 0,
    free_quantity DECIMAL(18, 4) DEFAULT 0,
    item_discount DECIMAL(18, 4) DEFAULT 0,
    line_total DECIMAL(18, 4) DEFAULT 0,
    has_vat BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (invoice_id) REFERENCES invoice_requests(id) ON DELETE CASCADE
);

-- Create invoice_summaries table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='invoice_summaries' AND xtype='U')
CREATE TABLE invoice_summaries (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    invoice_id UNIQUEIDENTIFIER NOT NULL UNIQUE,
    subtotal DECIMAL(18, 4) DEFAULT 0,
    total_discount DECIMAL(18, 4) DEFAULT 0,
    vatable_amount DECIMAL(18, 4) DEFAULT 0,
    non_vatable_amount DECIMAL(18, 4) DEFAULT 0,
    vat_amount DECIMAL(18, 4) DEFAULT 0,
    net_amount DECIMAL(18, 4) DEFAULT 0,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (invoice_id) REFERENCES invoice_requests(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IX_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IX_user_roles_pos_tax_id ON user_roles(pos_tax_id);
CREATE INDEX IX_pos_stores_pos_tax_id ON pos_stores(pos_tax_id);
CREATE INDEX IX_buyer_profiles_pos_tax_id ON buyer_profiles(pos_tax_id);
CREATE INDEX IX_buyer_profiles_citizen_id ON buyer_profiles(citizen_id);
CREATE INDEX IX_buyer_profiles_company_tax_id ON buyer_profiles(company_tax_id);
CREATE INDEX IX_invoice_requests_pos_tax_id ON invoice_requests(pos_tax_id);
CREATE INDEX IX_invoice_requests_buyer_id ON invoice_requests(buyer_id);
CREATE INDEX IX_invoice_requests_status ON invoice_requests(status);
CREATE INDEX IX_invoice_requests_invoice_date ON invoice_requests(invoice_date);
CREATE INDEX IX_invoice_items_invoice_id ON invoice_items(invoice_id);

PRINT 'Database schema created successfully!';
