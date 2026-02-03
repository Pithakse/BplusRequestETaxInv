-- Fix RLS policy for invoice_requests to allow anonymous inserts
DROP POLICY IF EXISTS "Public can insert invoice requests" ON public.invoice_requests;

-- Recreate policy explicitly for anon role
CREATE POLICY "Public can insert invoice requests"
ON public.invoice_requests
FOR INSERT
TO anon
WITH CHECK (true);

-- Also ensure buyer_profiles allows anon inserts
DROP POLICY IF EXISTS "Public can insert buyer profiles" ON public.buyer_profiles;

CREATE POLICY "Public can insert buyer profiles"
ON public.buyer_profiles
FOR INSERT
TO anon
WITH CHECK (true);