-- Add new fields to pos_stores table
ALTER TABLE public.pos_stores
ADD COLUMN branch_number TEXT NOT NULL DEFAULT '00000',
ADD COLUMN branch_name TEXT NOT NULL DEFAULT 'สำนักงานใหญ่',
ADD COLUMN address_line TEXT NOT NULL DEFAULT '',
ADD COLUMN village_no TEXT,
ADD COLUMN road TEXT,
ADD COLUMN sub_district TEXT NOT NULL DEFAULT '',
ADD COLUMN district TEXT NOT NULL DEFAULT '',
ADD COLUMN province TEXT NOT NULL DEFAULT '',
ADD COLUMN zip_code TEXT NOT NULL DEFAULT '',
ADD COLUMN phone TEXT NOT NULL DEFAULT '',
ADD COLUMN email TEXT NOT NULL DEFAULT '',
ADD COLUMN support_message TEXT NOT NULL DEFAULT 'กรณีที่ไม่ได้รับเอกสารใน 24 ชั่วโมง กรุณาติดต่อฝ่ายลูกค้าสัมพันธ์';

-- Add index for better search performance
CREATE INDEX idx_pos_stores_tax_id ON public.pos_stores(pos_tax_id);