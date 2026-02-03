-- Allow public to insert invoice requests (customer-facing form)
CREATE POLICY "Allow public insert invoice requests"
ON public.invoice_requests
FOR INSERT
WITH CHECK (
  -- Validate required fields
  short_invoice_no IS NOT NULL AND
  short_invoice_no != '' AND
  pos_tax_id IS NOT NULL AND
  pos_tax_id != '' AND
  branch_no IS NOT NULL AND
  amount >= 0
);