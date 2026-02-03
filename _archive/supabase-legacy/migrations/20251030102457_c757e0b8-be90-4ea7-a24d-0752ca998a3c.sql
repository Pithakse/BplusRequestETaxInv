-- Completely disable RLS on both tables for testing
ALTER TABLE public.buyer_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_requests DISABLE ROW LEVEL SECURITY;