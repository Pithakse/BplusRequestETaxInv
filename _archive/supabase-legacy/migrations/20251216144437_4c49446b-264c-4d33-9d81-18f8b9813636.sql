-- Fix 1: Drop the overly permissive public buyer profiles policy
DROP POLICY IF EXISTS "Public can search buyer profiles by pos_tax_id" ON public.buyer_profiles;

-- Fix 2: Add validated INSERT policy for invoice_requests
-- This allows public inserts but with strict validation
CREATE POLICY "Allow public insert invoice requests with validation"
  ON public.invoice_requests FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    -- Validate required fields are not empty
    short_invoice_no IS NOT NULL AND
    length(short_invoice_no) > 0 AND
    pos_tax_id IS NOT NULL AND
    length(pos_tax_id) = 13 AND
    branch_no IS NOT NULL AND
    length(branch_no) > 0 AND
    -- Validate amount is reasonable
    amount >= 0 AND
    amount <= 100000000 AND
    -- Validate invoice_date is present
    invoice_date IS NOT NULL AND
    -- Ensure pos_store exists and is active
    EXISTS (
      SELECT 1 FROM public.pos_stores 
      WHERE pos_stores.pos_tax_id = invoice_requests.pos_tax_id 
      AND pos_stores.branch_number = invoice_requests.branch_no
      AND pos_stores.is_active = true
    )
  );