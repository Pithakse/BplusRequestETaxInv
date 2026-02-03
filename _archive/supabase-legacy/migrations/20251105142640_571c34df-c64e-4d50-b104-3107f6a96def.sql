-- Drop existing restrictive INSERT policy
DROP POLICY IF EXISTS "Public can insert invoice requests" ON public.invoice_requests;

-- Create new policy that allows anyone to insert if buyer_id exists in buyer_profiles
CREATE POLICY "Anyone can insert invoice requests with valid buyer"
ON public.invoice_requests
FOR INSERT
TO public
WITH CHECK (
  buyer_id IS NULL OR EXISTS (
    SELECT 1 FROM public.buyer_profiles WHERE id = buyer_id
  )
);