-- Drop all existing INSERT policies on invoice_requests
DROP POLICY IF EXISTS "Allow anon insert invoice requests" ON public.invoice_requests;
DROP POLICY IF EXISTS "Allow authenticated insert invoice requests" ON public.invoice_requests;

-- Create single INSERT policy for both anon and authenticated
CREATE POLICY "Public can insert invoice requests"
ON public.invoice_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (true);