
-- เพิ่ม Foreign Key Constraints
ALTER TABLE invoice_items
ADD CONSTRAINT fk_invoice_items_invoice_id
FOREIGN KEY (invoice_id) REFERENCES invoice_requests(id)
ON DELETE CASCADE;

ALTER TABLE invoice_summaries
ADD CONSTRAINT fk_invoice_summaries_invoice_id
FOREIGN KEY (invoice_id) REFERENCES invoice_requests(id)
ON DELETE CASCADE;

-- สร้าง index เพื่อเพิ่มประสิทธิภาพ
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_sequence ON invoice_items(invoice_id, item_sequence);
CREATE INDEX IF NOT EXISTS idx_invoice_summaries_invoice_id ON invoice_summaries(invoice_id);
