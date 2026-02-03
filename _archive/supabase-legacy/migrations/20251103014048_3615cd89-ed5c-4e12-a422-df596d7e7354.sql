-- Fix Critical Security Issues: Enable RLS and Add Server-Side Validation

-- 1. Enable RLS on buyer_profiles table (CRITICAL - currently exposes all customer PII)
ALTER TABLE public.buyer_profiles ENABLE ROW LEVEL SECURITY;

-- 2. Enable RLS on invoice_requests table (CRITICAL - currently exposes all business transactions)
ALTER TABLE public.invoice_requests ENABLE ROW LEVEL SECURITY;

-- 3. Drop old policies that were created when RLS was disabled
DROP POLICY IF EXISTS "Allow authenticated read buyer profiles" ON public.buyer_profiles;
DROP POLICY IF EXISTS "Allow public insert buyer profiles" ON public.buyer_profiles;
DROP POLICY IF EXISTS "Allow authenticated read invoice requests" ON public.invoice_requests;
DROP POLICY IF EXISTS "Allow public insert invoice requests" ON public.invoice_requests;
DROP POLICY IF EXISTS "Allow authenticated update invoice requests" ON public.invoice_requests;

-- 4. Create proper RLS policies for buyer_profiles
-- Allow public to insert (needed for invoice request flow)
CREATE POLICY "Public can insert buyer profiles" 
  ON public.buyer_profiles 
  FOR INSERT 
  WITH CHECK (true);

-- Only authenticated admin and store_owners can read buyer profiles
CREATE POLICY "Authenticated users read buyer profiles" 
  ON public.buyer_profiles 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND (
      has_role(auth.uid(), 'admin'::app_role) OR 
      (has_role(auth.uid(), 'store_owner'::app_role) AND pos_tax_id = get_user_pos_tax_id(auth.uid()))
    )
  );

-- 5. Create proper RLS policies for invoice_requests
-- Allow public to insert (needed for invoice request flow)
CREATE POLICY "Public can insert invoice requests" 
  ON public.invoice_requests 
  FOR INSERT 
  WITH CHECK (true);

-- Only authenticated admin and store_owners can read invoice requests
CREATE POLICY "Authenticated users read invoice requests" 
  ON public.invoice_requests 
  FOR SELECT 
  USING (
    auth.uid() IS NOT NULL AND (
      has_role(auth.uid(), 'admin'::app_role) OR 
      (has_role(auth.uid(), 'store_owner'::app_role) AND pos_tax_id = get_user_pos_tax_id(auth.uid()))
    )
  );

-- Allow authenticated users to update invoice requests
CREATE POLICY "Store owners update invoice requests" 
  ON public.invoice_requests 
  FOR UPDATE 
  USING (
    auth.uid() IS NOT NULL AND (
      has_role(auth.uid(), 'admin'::app_role) OR 
      (has_role(auth.uid(), 'store_owner'::app_role) AND pos_tax_id = get_user_pos_tax_id(auth.uid()))
    )
  );

-- 6. Add database constraints for server-side input validation
-- Validate phone number format (Thai format: 0 + 8-9 digits for landline/mobile)
ALTER TABLE public.buyer_profiles 
  ADD CONSTRAINT valid_phone_format 
  CHECK (phone ~ '^0[0-9]{8,9}$');

-- Validate email format
ALTER TABLE public.buyer_profiles 
  ADD CONSTRAINT valid_email_format 
  CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

-- Validate citizen ID length (Thai citizen ID is 13 digits)
ALTER TABLE public.buyer_profiles 
  ADD CONSTRAINT valid_citizen_id_length 
  CHECK (citizen_id IS NULL OR (citizen_id ~ '^\d{13}$'));

-- Validate company tax ID length (Thai tax ID is 13 digits)
ALTER TABLE public.buyer_profiles 
  ADD CONSTRAINT valid_company_tax_id_length 
  CHECK (company_tax_id IS NULL OR (company_tax_id ~ '^\d{13}$'));

-- Validate zip code format (5 digits)
ALTER TABLE public.buyer_profiles 
  ADD CONSTRAINT valid_zip_code_format 
  CHECK (zip_code ~ '^\d{5}$');

-- Validate POS tax ID format (13 digits)
ALTER TABLE public.buyer_profiles 
  ADD CONSTRAINT valid_pos_tax_id_format 
  CHECK (pos_tax_id ~ '^\d{13}$');

-- Add constraints to invoice_requests
ALTER TABLE public.invoice_requests 
  ADD CONSTRAINT valid_invoice_pos_tax_id 
  CHECK (pos_tax_id ~ '^\d{13}$');

ALTER TABLE public.invoice_requests 
  ADD CONSTRAINT valid_invoice_amount 
  CHECK (amount >= 0);

-- Add constraints to pos_stores
ALTER TABLE public.pos_stores 
  ADD CONSTRAINT valid_store_pos_tax_id 
  CHECK (pos_tax_id ~ '^\d{13}$');

ALTER TABLE public.pos_stores 
  ADD CONSTRAINT valid_store_phone 
  CHECK (phone ~ '^0[0-9]{8,9}$');

ALTER TABLE public.pos_stores 
  ADD CONSTRAINT valid_store_email 
  CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

ALTER TABLE public.pos_stores 
  ADD CONSTRAINT valid_store_zip_code 
  CHECK (zip_code ~ '^\d{5}$');