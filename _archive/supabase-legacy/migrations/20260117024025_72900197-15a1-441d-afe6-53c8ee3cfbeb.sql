-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Public can insert buyer profiles" ON public.buyer_profiles;

-- Create a more secure INSERT policy that validates required fields
CREATE POLICY "Public can insert buyer profiles with validation" 
ON public.buyer_profiles 
FOR INSERT 
TO anon, authenticated
WITH CHECK (
    -- Validate required fields are not empty
    entity_type IS NOT NULL AND length(entity_type) > 0
    AND address_line IS NOT NULL AND length(address_line) > 0
    AND sub_district IS NOT NULL AND length(sub_district) > 0
    AND district IS NOT NULL AND length(district) > 0
    AND province IS NOT NULL AND length(province) > 0
    AND zip_code IS NOT NULL AND length(zip_code) = 5
    AND phone IS NOT NULL AND length(phone) >= 9
    AND email IS NOT NULL AND length(email) >= 5
    -- Validate pos_tax_id references an active store
    AND pos_tax_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM pos_stores WHERE pos_stores.pos_tax_id = buyer_profiles.pos_tax_id AND is_active = true
    )
    -- For company type, require tax_id
    AND (
        entity_type = 'individual' 
        OR (entity_type = 'company' AND company_tax_id IS NOT NULL AND length(company_tax_id) = 13)
    )
);