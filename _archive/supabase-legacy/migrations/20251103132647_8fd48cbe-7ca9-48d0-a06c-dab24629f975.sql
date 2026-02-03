-- Add UPDATE policies for pos_stores
CREATE POLICY "Admins can update pos_stores" 
ON public.pos_stores 
FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Store owners can update their store" 
ON public.pos_stores
FOR UPDATE 
USING (
  has_role(auth.uid(), 'store_owner'::app_role) AND 
  pos_tax_id = get_user_pos_tax_id(auth.uid())
)
WITH CHECK (
  has_role(auth.uid(), 'store_owner'::app_role) AND 
  pos_tax_id = get_user_pos_tax_id(auth.uid())
);

-- Add DELETE policy for pos_stores
CREATE POLICY "Admins can delete pos_stores" 
ON public.pos_stores 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));