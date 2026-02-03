-- Drop the existing restrictive INSERT policy on invoice_requests
DROP POLICY IF EXISTS "Allow public insert invoice requests" ON public.invoice_requests;

-- Create a permissive INSERT policy for anon and authenticated roles
CREATE POLICY "Allow public insert invoice requests"
ON public.invoice_requests
AS PERMISSIVE
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Re-enable RLS on buyer_profiles with proper policy
ALTER TABLE public.buyer_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert buyer profiles" ON public.buyer_profiles;

CREATE POLICY "Allow public insert buyer profiles"
ON public.buyer_profiles
AS PERMISSIVE
FOR INSERT
TO anon, authenticated
WITH CHECK (true);