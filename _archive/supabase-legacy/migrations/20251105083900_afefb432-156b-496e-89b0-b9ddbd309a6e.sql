-- Fix RLS policy for invoice_requests INSERT
-- Drop the existing restrictive policy and create a proper permissive policy

DROP POLICY IF EXISTS "Public can insert invoice requests" ON public.invoice_requests;

-- Create a permissive INSERT policy for public users
CREATE POLICY "Public can insert invoice requests" 
ON public.invoice_requests 
FOR INSERT 
TO public
WITH CHECK (true);

-- This allows customers to create invoice requests without being logged in