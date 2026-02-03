-- Drop all existing INSERT policies on invoice_requests
DROP POLICY IF EXISTS "Allow anon and authenticated insert with valid buyer" ON public.invoice_requests;
DROP POLICY IF EXISTS "Anyone can insert invoice requests with valid buyer" ON public.invoice_requests;
DROP POLICY IF EXISTS "Public can insert invoice requests" ON public.invoice_requests;

-- Create new policy with no conditions - allows anyone to insert
CREATE POLICY "Public insert invoice requests"
ON public.invoice_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (true);