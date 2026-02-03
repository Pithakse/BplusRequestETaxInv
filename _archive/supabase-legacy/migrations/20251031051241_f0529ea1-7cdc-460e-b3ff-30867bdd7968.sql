-- เพิ่ม column amount ใน invoice_requests เพื่อเก็บยอดเงินตามใบกำกับภาษี
ALTER TABLE invoice_requests
ADD COLUMN amount DECIMAL(15,2) NOT NULL DEFAULT 0;

-- เพิ่ม column pos_tax_id ใน buyer_profiles เพื่อผูกข้อมูลผู้ซื้อกับร้านค้า
ALTER TABLE buyer_profiles
ADD COLUMN pos_tax_id TEXT NOT NULL DEFAULT '';

-- เพิ่ม index เพื่อเพิ่มประสิทธิภาพการค้นหา
CREATE INDEX idx_buyer_profiles_pos_tax_id ON buyer_profiles(pos_tax_id);
CREATE INDEX idx_buyer_profiles_search ON buyer_profiles(pos_tax_id, entity_type, citizen_id) WHERE entity_type = 'individual';
CREATE INDEX idx_buyer_profiles_company_search ON buyer_profiles(pos_tax_id, entity_type, company_tax_id) WHERE entity_type = 'company';