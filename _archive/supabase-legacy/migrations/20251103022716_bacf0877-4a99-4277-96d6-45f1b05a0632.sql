-- Add foreign key constraint between invoice_requests and pos_stores
ALTER TABLE public.invoice_requests
ADD CONSTRAINT invoice_requests_pos_tax_id_fkey
FOREIGN KEY (pos_tax_id) 
REFERENCES public.pos_stores(pos_tax_id)
ON DELETE RESTRICT
ON UPDATE CASCADE;