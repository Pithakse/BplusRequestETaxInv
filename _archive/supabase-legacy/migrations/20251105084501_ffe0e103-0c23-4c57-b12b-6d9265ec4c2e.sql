-- Fix RLS policy to be PERMISSIVE instead of RESTRICTIVE
-- Drop and recreate the policy correctly

DROP POLICY IF EXISTS "Public can insert invoice requests" ON public.invoice_requests;

-- Create a PERMISSIVE INSERT policy (AS PERMISSIVE is the default)
CREATE POLICY "Public can insert invoice requests" 
ON public.invoice_requests 
AS PERMISSIVE
FOR INSERT 
TO public
WITH CHECK (true);

-- This allows anyone (including non-authenticated users) to insert invoice requests