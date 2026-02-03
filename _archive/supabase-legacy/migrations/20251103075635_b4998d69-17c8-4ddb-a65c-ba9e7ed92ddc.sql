-- ลบ RLS policies เก่าของ invoice_items
DROP POLICY IF EXISTS "Allow authenticated read invoice items" ON invoice_items;
DROP POLICY IF EXISTS "Allow authenticated insert invoice items" ON invoice_items;
DROP POLICY IF EXISTS "Allow authenticated update invoice items" ON invoice_items;
DROP POLICY IF EXISTS "Allow authenticated delete invoice items" ON invoice_items;

-- ลบ RLS policies เก่าของ invoice_summaries
DROP POLICY IF EXISTS "Allow authenticated read invoice summaries" ON invoice_summaries;
DROP POLICY IF EXISTS "Allow authenticated insert invoice summaries" ON invoice_summaries;
DROP POLICY IF EXISTS "Allow authenticated update invoice summaries" ON invoice_summaries;
DROP POLICY IF EXISTS "Allow authenticated delete invoice summaries" ON invoice_summaries;

-- ลบ pos_tax_id columns
ALTER TABLE invoice_items DROP COLUMN IF EXISTS pos_tax_id;
ALTER TABLE invoice_summaries DROP COLUMN IF EXISTS pos_tax_id;

-- เพิ่ม item_sequence ใน invoice_items
ALTER TABLE invoice_items
ADD COLUMN IF NOT EXISTS item_sequence INTEGER NOT NULL DEFAULT 1;

COMMENT ON COLUMN invoice_items.item_sequence IS 'ลำดับที่ของสินค้าในบิล (1, 2, 3, ...)';

-- สร้าง RLS policies ใหม่สำหรับ invoice_items (ใช้ foreign key relationship)
CREATE POLICY "Allow authenticated read invoice items" 
ON invoice_items FOR SELECT 
USING (
  auth.uid() IS NOT NULL AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    (has_role(auth.uid(), 'store_owner'::app_role) AND 
     EXISTS (
       SELECT 1 FROM invoice_requests 
       WHERE invoice_requests.id = invoice_items.invoice_id 
       AND invoice_requests.pos_tax_id = get_user_pos_tax_id(auth.uid())
     ))
  )
);

CREATE POLICY "Allow authenticated insert invoice items" 
ON invoice_items FOR INSERT 
WITH CHECK (
  auth.uid() IS NOT NULL AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    (has_role(auth.uid(), 'store_owner'::app_role) AND 
     EXISTS (
       SELECT 1 FROM invoice_requests 
       WHERE invoice_requests.id = invoice_items.invoice_id 
       AND invoice_requests.pos_tax_id = get_user_pos_tax_id(auth.uid())
     ))
  )
);

CREATE POLICY "Allow authenticated update invoice items" 
ON invoice_items FOR UPDATE 
USING (
  auth.uid() IS NOT NULL AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    (has_role(auth.uid(), 'store_owner'::app_role) AND 
     EXISTS (
       SELECT 1 FROM invoice_requests 
       WHERE invoice_requests.id = invoice_items.invoice_id 
       AND invoice_requests.pos_tax_id = get_user_pos_tax_id(auth.uid())
     ))
  )
);

CREATE POLICY "Allow authenticated delete invoice items" 
ON invoice_items FOR DELETE 
USING (
  auth.uid() IS NOT NULL AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    (has_role(auth.uid(), 'store_owner'::app_role) AND 
     EXISTS (
       SELECT 1 FROM invoice_requests 
       WHERE invoice_requests.id = invoice_items.invoice_id 
       AND invoice_requests.pos_tax_id = get_user_pos_tax_id(auth.uid())
     ))
  )
);

-- สร้าง RLS policies ใหม่สำหรับ invoice_summaries (ใช้ foreign key relationship)
CREATE POLICY "Allow authenticated read invoice summaries" 
ON invoice_summaries FOR SELECT 
USING (
  auth.uid() IS NOT NULL AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    (has_role(auth.uid(), 'store_owner'::app_role) AND 
     EXISTS (
       SELECT 1 FROM invoice_requests 
       WHERE invoice_requests.id = invoice_summaries.invoice_id 
       AND invoice_requests.pos_tax_id = get_user_pos_tax_id(auth.uid())
     ))
  )
);

CREATE POLICY "Allow authenticated insert invoice summaries" 
ON invoice_summaries FOR INSERT 
WITH CHECK (
  auth.uid() IS NOT NULL AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    (has_role(auth.uid(), 'store_owner'::app_role) AND 
     EXISTS (
       SELECT 1 FROM invoice_requests 
       WHERE invoice_requests.id = invoice_summaries.invoice_id 
       AND invoice_requests.pos_tax_id = get_user_pos_tax_id(auth.uid())
     ))
  )
);

CREATE POLICY "Allow authenticated update invoice summaries" 
ON invoice_summaries FOR UPDATE 
USING (
  auth.uid() IS NOT NULL AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    (has_role(auth.uid(), 'store_owner'::app_role) AND 
     EXISTS (
       SELECT 1 FROM invoice_requests 
       WHERE invoice_requests.id = invoice_summaries.invoice_id 
       AND invoice_requests.pos_tax_id = get_user_pos_tax_id(auth.uid())
     ))
  )
);

CREATE POLICY "Allow authenticated delete invoice summaries" 
ON invoice_summaries FOR DELETE 
USING (
  auth.uid() IS NOT NULL AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    (has_role(auth.uid(), 'store_owner'::app_role) AND 
     EXISTS (
       SELECT 1 FROM invoice_requests 
       WHERE invoice_requests.id = invoice_summaries.invoice_id 
       AND invoice_requests.pos_tax_id = get_user_pos_tax_id(auth.uid())
     ))
  )
);