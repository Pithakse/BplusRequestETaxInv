-- 1. Drop all existing INSERT policies on invoice_requests
DROP POLICY IF EXISTS "Public can insert invoice requests" ON public.invoice_requests;
DROP POLICY IF EXISTS "Allow anon insert invoice requests" ON public.invoice_requests;
DROP POLICY IF EXISTS "Allow authenticated insert invoice requests" ON public.invoice_requests;

-- ไม่สร้าง policy ใหม่ เพื่อให้สามารถ insert ได้ทุกกรณี