-- 1. เพิ่ม field ประเภทร้านค้าใน pos_stores
ALTER TABLE public.pos_stores 
ADD COLUMN invoice_type text NOT NULL DEFAULT 'full_tax_invoice' CHECK (invoice_type IN ('e_tax_invoice', 'full_tax_invoice'));

COMMENT ON COLUMN public.pos_stores.invoice_type IS 'ประเภทใบกำกับภาษี: e_tax_invoice = ใบกำกับภาษีอิเล็กทรอนิกส์, full_tax_invoice = ใบกำกับภาษีเต็มรูป';

-- 5. เพิ่ม field สาขาสำหรับนิติบุคคลใน buyer_profiles
ALTER TABLE public.buyer_profiles 
ADD COLUMN branch_number text DEFAULT '00000',
ADD COLUMN branch_name text DEFAULT 'สำนักงานใหญ่';

-- 6. เปลี่ยน email เป็น required
ALTER TABLE public.buyer_profiles 
ALTER COLUMN email SET NOT NULL;

-- 7. แก้ RLS policy - ต้องให้ public สามารถ insert ได้โดยไม่ต้อง auth
DROP POLICY IF EXISTS "Allow public insert buyer profiles" ON public.buyer_profiles;

CREATE POLICY "Allow anyone to insert buyer profiles" 
ON public.buyer_profiles 
FOR INSERT 
WITH CHECK (true);