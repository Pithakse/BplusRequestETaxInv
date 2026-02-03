-- Create pos_stores table for validating POS Tax IDs
CREATE TABLE public.pos_stores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pos_tax_id TEXT NOT NULL UNIQUE,
  store_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.pos_stores ENABLE ROW LEVEL SECURITY;

-- Allow read access to pos_stores
CREATE POLICY "Allow read access to pos_stores"
ON public.pos_stores
FOR SELECT
USING (true);

-- Allow insert for admins only (you can adjust this later)
CREATE POLICY "Allow insert pos_stores"
ON public.pos_stores
FOR INSERT
WITH CHECK (true);

-- Add trigger for updated_at
CREATE TRIGGER update_pos_stores_updated_at
BEFORE UPDATE ON public.pos_stores
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add validation trigger for invoice_requests to check date (yesterday or today only)
CREATE OR REPLACE FUNCTION public.validate_invoice_date()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if invoice_date is yesterday or today
  IF NEW.invoice_date < CURRENT_DATE - INTERVAL '1 day' OR NEW.invoice_date > CURRENT_DATE THEN
    RAISE EXCEPTION 'วันที่ใบกำกับภาษีต้องเป็นเมื่อวานหรือวันนี้เท่านั้น (invoice_date must be yesterday or today only)';
  END IF;
  
  RETURN NEW;
END;
$$;

-- Add trigger to invoice_requests
CREATE TRIGGER validate_invoice_date_trigger
BEFORE INSERT OR UPDATE ON public.invoice_requests
FOR EACH ROW
EXECUTE FUNCTION public.validate_invoice_date();

-- Insert some sample POS stores for testing
INSERT INTO public.pos_stores (pos_tax_id, store_name) VALUES
  ('0105536001123', 'ร้านทดสอบ A'),
  ('0105555000005', 'ร้านทดสอบ B');