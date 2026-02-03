-- Drop existing restrictive policy
DROP POLICY IF EXISTS "Public can insert buyer profiles" ON public.buyer_profiles;

-- Create proper permissive policy for public inserts
CREATE POLICY "Public can insert buyer profiles"
ON public.buyer_profiles
FOR INSERT
TO anon, authenticated
WITH CHECK (true);