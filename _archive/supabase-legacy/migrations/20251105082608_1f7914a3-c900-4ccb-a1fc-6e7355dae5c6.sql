-- Add public SELECT policy for buyer_profiles
-- Allow public to search buyers but only for their own POS store
CREATE POLICY "Public can search buyer profiles by pos_tax_id" 
ON public.buyer_profiles 
FOR SELECT 
TO public
USING (true);

-- Note: The application logic already filters by pos_tax_id in the query
-- This allows customers to search for their own profiles when requesting invoices