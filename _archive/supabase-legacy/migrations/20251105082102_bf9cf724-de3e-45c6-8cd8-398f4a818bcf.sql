-- Drop the existing restrictive INSERT policy
DROP POLICY IF EXISTS "Public can insert buyer profiles" ON public.buyer_profiles;

-- Create a new PERMISSIVE INSERT policy to allow public inserts
CREATE POLICY "Public can insert buyer profiles" 
ON public.buyer_profiles 
FOR INSERT 
TO public
WITH CHECK (true);