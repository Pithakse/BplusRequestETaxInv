-- Fix RLS policy to use 'anon' role instead of 'public'
-- Drop existing policy and recreate with correct role

DROP POLICY IF EXISTS "Public can insert invoice requests" ON public.invoice_requests;

-- Create INSERT policy for anonymous (non-authenticated) users
CREATE POLICY "Public can insert invoice requests" 
ON public.invoice_requests 
AS PERMISSIVE
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);

-- This allows both anonymous and authenticated users to insert invoice requests