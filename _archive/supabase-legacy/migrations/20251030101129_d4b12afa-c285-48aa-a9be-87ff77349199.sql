-- Drop the existing restrictive INSERT policy
DROP POLICY IF EXISTS "Allow anyone to insert buyer profiles" ON public.buyer_profiles;

-- Create a new PERMISSIVE INSERT policy
CREATE POLICY "Allow anyone to insert buyer profiles"
ON public.buyer_profiles
FOR INSERT
TO public
WITH CHECK (true);