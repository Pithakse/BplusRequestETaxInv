-- Disable RLS temporarily to test
ALTER TABLE public.buyer_profiles DISABLE ROW LEVEL SECURITY;

-- Re-enable RLS
ALTER TABLE public.buyer_profiles ENABLE ROW LEVEL SECURITY;

-- Drop all existing INSERT policies
DROP POLICY IF EXISTS "Allow anyone to insert buyer profiles" ON public.buyer_profiles;

-- Create a simple, permissive INSERT policy for anon and authenticated roles
CREATE POLICY "Allow public insert buyer profiles"
ON public.buyer_profiles
AS PERMISSIVE
FOR INSERT
TO anon, authenticated
WITH CHECK (true);