-- Enable RLS back on invoice_requests
ALTER TABLE public.invoice_requests ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies on invoice_requests
DROP POLICY IF EXISTS "Public insert invoice requests" ON public.invoice_requests;
DROP POLICY IF EXISTS "Authenticated users read invoice requests" ON public.invoice_requests;
DROP POLICY IF EXISTS "Store owners update invoice requests" ON public.invoice_requests;
DROP POLICY IF EXISTS "Allow anon and authenticated insert with valid buyer" ON public.invoice_requests;
DROP POLICY IF EXISTS "Anyone can insert invoice requests with valid buyer" ON public.invoice_requests;
DROP POLICY IF EXISTS "Public can insert invoice requests" ON public.invoice_requests;

-- Create new simple policies
-- Allow anonymous users to insert invoice requests (for public invoice creation)
CREATE POLICY "Allow anon insert invoice requests"
ON public.invoice_requests
FOR INSERT
TO anon
WITH CHECK (true);

-- Allow authenticated users to insert invoice requests
CREATE POLICY "Allow authenticated insert invoice requests"
ON public.invoice_requests
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Allow admins to select all invoice requests
CREATE POLICY "Admins can select all invoice requests"
ON public.invoice_requests
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Allow store owners to select their own store's invoice requests
CREATE POLICY "Store owners can select their invoice requests"
ON public.invoice_requests
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'store_owner'::app_role) 
  AND pos_tax_id = get_user_pos_tax_id(auth.uid())
);

-- Allow admins to update all invoice requests
CREATE POLICY "Admins can update all invoice requests"
ON public.invoice_requests
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Allow store owners to update their own store's invoice requests
CREATE POLICY "Store owners can update their invoice requests"
ON public.invoice_requests
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'store_owner'::app_role) 
  AND pos_tax_id = get_user_pos_tax_id(auth.uid())
)
WITH CHECK (
  has_role(auth.uid(), 'store_owner'::app_role) 
  AND pos_tax_id = get_user_pos_tax_id(auth.uid())
);