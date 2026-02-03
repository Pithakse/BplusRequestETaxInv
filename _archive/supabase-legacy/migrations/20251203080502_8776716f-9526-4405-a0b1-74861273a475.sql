-- Drop existing policy
DROP POLICY IF EXISTS "Allow public insert invoice requests" ON public.invoice_requests;

-- Create policy explicitly for anon and authenticated roles
CREATE POLICY "Allow public insert invoice requests"
ON public.invoice_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (
  short_invoice_no IS NOT NULL AND
  short_invoice_no != '' AND
  pos_tax_id IS NOT NULL AND
  pos_tax_id != '' AND
  branch_no IS NOT NULL AND
  amount >= 0
);