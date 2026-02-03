-- Fix buyer_profiles RLS policies to use 'anon' and 'authenticated' roles
-- Drop existing policies and recreate with correct roles

DROP POLICY IF EXISTS "Public can insert buyer profiles" ON public.buyer_profiles;
DROP POLICY IF EXISTS "Public can search buyer profiles by pos_tax_id" ON public.buyer_profiles;

-- Allow anonymous and authenticated users to insert buyer profiles
CREATE POLICY "Public can insert buyer profiles" 
ON public.buyer_profiles 
AS PERMISSIVE
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);

-- Allow anonymous and authenticated users to search buyer profiles
CREATE POLICY "Public can search buyer profiles by pos_tax_id" 
ON public.buyer_profiles 
AS PERMISSIVE
FOR SELECT 
TO anon, authenticated
USING (true);

-- Now both anonymous (not logged in) and authenticated users can create and search buyers