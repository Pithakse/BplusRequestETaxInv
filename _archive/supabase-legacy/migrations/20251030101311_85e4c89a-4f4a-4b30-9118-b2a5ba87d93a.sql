-- Drop the existing policy
DROP POLICY IF EXISTS "Allow anyone to insert buyer profiles" ON public.buyer_profiles;

-- Create a new policy that allows both authenticated and anonymous users to insert
CREATE POLICY "Allow anyone to insert buyer profiles"
ON public.buyer_profiles
FOR INSERT
TO authenticated, anon
WITH CHECK (true);