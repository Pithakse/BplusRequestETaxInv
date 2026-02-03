-- สร้าง foreign key relationships ระหว่าง invoice_items และ invoice_summaries กับ invoice_requests

-- เพิ่ม foreign key สำหรับ invoice_items
ALTER TABLE invoice_items
DROP CONSTRAINT IF EXISTS invoice_items_invoice_id_fkey;

ALTER TABLE invoice_items
ADD CONSTRAINT invoice_items_invoice_id_fkey 
FOREIGN KEY (invoice_id) 
REFERENCES invoice_requests(id) 
ON DELETE CASCADE;

-- เพิ่ม foreign key สำหรับ invoice_summaries
ALTER TABLE invoice_summaries
DROP CONSTRAINT IF EXISTS invoice_summaries_invoice_id_fkey;

ALTER TABLE invoice_summaries
ADD CONSTRAINT invoice_summaries_invoice_id_fkey 
FOREIGN KEY (invoice_id) 
REFERENCES invoice_requests(id) 
ON DELETE CASCADE;