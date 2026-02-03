-- Drop existing policy
DROP POLICY IF EXISTS "Anyone can insert invoice requests with valid buyer" ON public.invoice_requests;

-- Create new policy that explicitly allows both anon and authenticated roles
CREATE POLICY "Allow anon and authenticated insert with valid buyer"
ON public.invoice_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (
  buyer_id IS NULL OR EXISTS (
    SELECT 1 FROM public.buyer_profiles WHERE id = buyer_id
  )
);