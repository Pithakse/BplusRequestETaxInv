-- 1. เพิ่มฟิลด์ใหม่ในตาราง pos_stores
ALTER TABLE public.pos_stores 
ADD COLUMN IF NOT EXISTS logo_url text,
ADD COLUMN IF NOT EXISTS terms_and_conditions text,
ADD COLUMN IF NOT EXISTS warranty_policy text;

-- 2. สร้างตาราง invoice_items
CREATE TABLE IF NOT EXISTS public.invoice_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id uuid NOT NULL REFERENCES public.invoice_requests(id) ON DELETE CASCADE,
  pos_tax_id text NOT NULL DEFAULT '',
  item_code text,
  item_name text NOT NULL,
  quantity numeric NOT NULL DEFAULT 0,
  unit_price numeric NOT NULL DEFAULT 0,
  free_quantity numeric NOT NULL DEFAULT 0,
  item_discount numeric NOT NULL DEFAULT 0,
  line_total numeric NOT NULL DEFAULT 0,
  has_vat boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- 3. สร้างตาราง invoice_summaries
CREATE TABLE IF NOT EXISTS public.invoice_summaries (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id uuid NOT NULL REFERENCES public.invoice_requests(id) ON DELETE CASCADE UNIQUE,
  pos_tax_id text NOT NULL DEFAULT '',
  subtotal numeric NOT NULL DEFAULT 0,
  total_discount numeric NOT NULL DEFAULT 0,
  net_amount numeric NOT NULL DEFAULT 0,
  vatable_amount numeric NOT NULL DEFAULT 0,
  vat_amount numeric NOT NULL DEFAULT 0,
  non_vatable_amount numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- 4. Enable RLS สำหรับตารางใหม่
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_summaries ENABLE ROW LEVEL SECURITY;

-- 5. สร้าง RLS policies สำหรับ invoice_items
CREATE POLICY "Allow authenticated read invoice items" 
ON public.invoice_items 
FOR SELECT 
USING (
  (auth.uid() IS NOT NULL) AND 
  (has_role(auth.uid(), 'admin'::app_role) OR 
   (has_role(auth.uid(), 'store_owner'::app_role) AND 
    (pos_tax_id = get_user_pos_tax_id(auth.uid()))))
);

CREATE POLICY "Allow authenticated insert invoice items" 
ON public.invoice_items 
FOR INSERT 
WITH CHECK (
  (auth.uid() IS NOT NULL) AND 
  (has_role(auth.uid(), 'admin'::app_role) OR 
   (has_role(auth.uid(), 'store_owner'::app_role) AND 
    (pos_tax_id = get_user_pos_tax_id(auth.uid()))))
);

CREATE POLICY "Allow authenticated update invoice items" 
ON public.invoice_items 
FOR UPDATE 
USING (
  (auth.uid() IS NOT NULL) AND 
  (has_role(auth.uid(), 'admin'::app_role) OR 
   (has_role(auth.uid(), 'store_owner'::app_role) AND 
    (pos_tax_id = get_user_pos_tax_id(auth.uid()))))
);

CREATE POLICY "Allow authenticated delete invoice items" 
ON public.invoice_items 
FOR DELETE 
USING (
  (auth.uid() IS NOT NULL) AND 
  (has_role(auth.uid(), 'admin'::app_role) OR 
   (has_role(auth.uid(), 'store_owner'::app_role) AND 
    (pos_tax_id = get_user_pos_tax_id(auth.uid()))))
);

-- 6. สร้าง RLS policies สำหรับ invoice_summaries
CREATE POLICY "Allow authenticated read invoice summaries" 
ON public.invoice_summaries 
FOR SELECT 
USING (
  (auth.uid() IS NOT NULL) AND 
  (has_role(auth.uid(), 'admin'::app_role) OR 
   (has_role(auth.uid(), 'store_owner'::app_role) AND 
    (pos_tax_id = get_user_pos_tax_id(auth.uid()))))
);

CREATE POLICY "Allow authenticated insert invoice summaries" 
ON public.invoice_summaries 
FOR INSERT 
WITH CHECK (
  (auth.uid() IS NOT NULL) AND 
  (has_role(auth.uid(), 'admin'::app_role) OR 
   (has_role(auth.uid(), 'store_owner'::app_role) AND 
    (pos_tax_id = get_user_pos_tax_id(auth.uid()))))
);

CREATE POLICY "Allow authenticated update invoice summaries" 
ON public.invoice_summaries 
FOR UPDATE 
USING (
  (auth.uid() IS NOT NULL) AND 
  (has_role(auth.uid(), 'admin'::app_role) OR 
   (has_role(auth.uid(), 'store_owner'::app_role) AND 
    (pos_tax_id = get_user_pos_tax_id(auth.uid()))))
);

CREATE POLICY "Allow authenticated delete invoice summaries" 
ON public.invoice_summaries 
FOR DELETE 
USING (
  (auth.uid() IS NOT NULL) AND 
  (has_role(auth.uid(), 'admin'::app_role) OR 
   (has_role(auth.uid(), 'store_owner'::app_role) AND 
    (pos_tax_id = get_user_pos_tax_id(auth.uid()))))
);

-- 7. สร้าง triggers สำหรับ updated_at
CREATE TRIGGER update_invoice_items_updated_at
BEFORE UPDATE ON public.invoice_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_invoice_summaries_updated_at
BEFORE UPDATE ON public.invoice_summaries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- 8. สร้าง indexes สำหรับประสิทธิภาพ
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON public.invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_pos_tax_id ON public.invoice_items(pos_tax_id);
CREATE INDEX IF NOT EXISTS idx_invoice_summaries_invoice_id ON public.invoice_summaries(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_summaries_pos_tax_id ON public.invoice_summaries(pos_tax_id);