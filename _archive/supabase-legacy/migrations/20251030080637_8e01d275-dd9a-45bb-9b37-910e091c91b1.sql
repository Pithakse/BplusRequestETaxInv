-- Update ร้านทดสอบ A to use e-Tax Invoice
UPDATE pos_stores 
SET 
  invoice_type = 'e_tax_invoice',
  updated_at = now()
WHERE store_name = 'ร้านทดสอบ A';