-- Add max_backdate_days column to pos_stores
ALTER TABLE public.pos_stores 
ADD COLUMN max_backdate_days integer NOT NULL DEFAULT 1;

-- Add constraint to limit values (0-365 days)
ALTER TABLE public.pos_stores 
ADD CONSTRAINT max_backdate_days_check CHECK (max_backdate_days >= 0 AND max_backdate_days <= 365);

-- Drop and recreate the validate_invoice_date trigger function to use store-specific settings
CREATE OR REPLACE FUNCTION public.validate_invoice_date()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  store_max_backdate integer;
BEGIN
  -- Get max_backdate_days from the relevant store
  SELECT COALESCE(max_backdate_days, 1) INTO store_max_backdate
  FROM public.pos_stores
  WHERE pos_tax_id = NEW.pos_tax_id
  LIMIT 1;
  
  -- Default to 1 if store not found
  IF store_max_backdate IS NULL THEN
    store_max_backdate := 1;
  END IF;
  
  -- Check if invoice_date is within allowed range
  IF NEW.invoice_date < CURRENT_DATE - (store_max_backdate || ' days')::interval OR NEW.invoice_date > CURRENT_DATE THEN
    RAISE EXCEPTION 'วันที่ใบกำกับภาษีต้องไม่เกิน % วันย้อนหลังจากวันนี้ (invoice_date must be within % days from today)', store_max_backdate, store_max_backdate;
  END IF;
  
  RETURN NEW;
END;
$function$;