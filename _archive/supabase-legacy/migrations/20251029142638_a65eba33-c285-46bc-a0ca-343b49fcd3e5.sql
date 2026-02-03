-- Phase 1: Create profiles and user roles tables with RLS

-- 1. Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'store_owner');

-- 2. Create profiles table for admin/store owners
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. Create user_roles table for role management
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  pos_tax_id TEXT REFERENCES public.pos_stores(pos_tax_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 4. Create security definer function to check role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 5. Create security definer function to get user's POS Tax ID
CREATE OR REPLACE FUNCTION public.get_user_pos_tax_id(_user_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pos_tax_id
  FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1
$$;

-- 6. Create trigger function for auto-creating profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$;

-- 7. Create trigger for auto-creating profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. Add updated_at trigger to profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 9. Update RLS policies for buyer_profiles
DROP POLICY IF EXISTS "Allow insert buyer profiles" ON public.buyer_profiles;
DROP POLICY IF EXISTS "Allow read access to buyer profiles" ON public.buyer_profiles;

-- Customers can insert without login
CREATE POLICY "Allow public insert buyer profiles"
ON public.buyer_profiles
FOR INSERT
WITH CHECK (true);

-- Only admin/store_owner can read
CREATE POLICY "Allow authenticated read buyer profiles"
ON public.buyer_profiles
FOR SELECT
USING (
  auth.uid() IS NOT NULL AND (
    public.has_role(auth.uid(), 'admin') OR
    public.has_role(auth.uid(), 'store_owner')
  )
);

-- 10. Update RLS policies for invoice_requests
DROP POLICY IF EXISTS "Allow insert invoice requests" ON public.invoice_requests;
DROP POLICY IF EXISTS "Allow read access to invoice requests" ON public.invoice_requests;

-- Customers can insert without login
CREATE POLICY "Allow public insert invoice requests"
ON public.invoice_requests
FOR INSERT
WITH CHECK (true);

-- Admin sees all, store_owner sees only their store
CREATE POLICY "Allow authenticated read invoice requests"
ON public.invoice_requests
FOR SELECT
USING (
  auth.uid() IS NOT NULL AND (
    public.has_role(auth.uid(), 'admin') OR
    (public.has_role(auth.uid(), 'store_owner') AND pos_tax_id = public.get_user_pos_tax_id(auth.uid()))
  )
);

-- Admin/store_owner can update status
CREATE POLICY "Allow authenticated update invoice requests"
ON public.invoice_requests
FOR UPDATE
USING (
  auth.uid() IS NOT NULL AND (
    public.has_role(auth.uid(), 'admin') OR
    (public.has_role(auth.uid(), 'store_owner') AND pos_tax_id = public.get_user_pos_tax_id(auth.uid()))
  )
);

-- 11. Update RLS policies for pos_stores
DROP POLICY IF EXISTS "Allow insert pos_stores" ON public.pos_stores;
DROP POLICY IF EXISTS "Allow read access to pos_stores" ON public.pos_stores;

-- Everyone can read (for validation)
CREATE POLICY "Allow public read pos_stores"
ON public.pos_stores
FOR SELECT
USING (true);

-- Only admin can insert
CREATE POLICY "Allow admin insert pos_stores"
ON public.pos_stores
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 12. RLS policies for profiles table
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id);

-- 13. RLS policies for user_roles table
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Only admins can insert roles"
ON public.user_roles
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 14. Add server-side validation constraints for buyer_profiles (excluding email validation)
ALTER TABLE public.buyer_profiles
ADD CONSTRAINT check_citizen_id_format 
  CHECK (citizen_id IS NULL OR citizen_id ~ '^\d{13}$'),
ADD CONSTRAINT check_company_tax_id_format 
  CHECK (company_tax_id IS NULL OR company_tax_id ~ '^\d{13}$'),
ADD CONSTRAINT check_phone_format 
  CHECK (phone ~ '^0\d{8,9}$'),
ADD CONSTRAINT check_zip_code_format 
  CHECK (zip_code ~ '^\d{5}$'),
ADD CONSTRAINT check_entity_type_data
  CHECK (
    (entity_type = 'individual' AND citizen_id IS NOT NULL AND company_tax_id IS NULL) OR
    (entity_type = 'company' AND company_tax_id IS NOT NULL AND citizen_id IS NULL)
  ),
ADD CONSTRAINT check_text_length
  CHECK (
    (full_name IS NULL OR length(full_name) <= 200) AND
    (company_name IS NULL OR length(company_name) <= 200) AND
    length(address_line) <= 500 AND
    (email IS NULL OR length(email) <= 255)
  );

-- 15. Add server-side validation constraints for invoice_requests
ALTER TABLE public.invoice_requests
ADD CONSTRAINT check_pos_tax_id_format 
  CHECK (pos_tax_id ~ '^\d{13}$'),
ADD CONSTRAINT check_short_invoice_format
  CHECK (length(short_invoice_no) <= 50);

-- 16. Add server-side validation constraints for pos_stores
ALTER TABLE public.pos_stores
ADD CONSTRAINT check_pos_store_tax_id_format 
  CHECK (pos_tax_id ~ '^\d{13}$'),
ADD CONSTRAINT check_store_name_length
  CHECK (length(store_name) <= 200);