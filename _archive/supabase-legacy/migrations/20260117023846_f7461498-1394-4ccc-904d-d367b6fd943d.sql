-- Drop the old function with date type parameters
DROP FUNCTION IF EXISTS public.get_pos_store_summary(text, text, date, date);
DROP FUNCTION IF EXISTS public.get_pos_store_summary_daily(text, text, date, date);