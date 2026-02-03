-- 1. เพิ่ม field is_active ในตาราง pos_stores
ALTER TABLE public.pos_stores 
ADD COLUMN is_active boolean NOT NULL DEFAULT true;

-- 2. สร้าง RLS policy สำหรับการแก้ไข is_active (เฉพาะ admin)
DROP POLICY IF EXISTS "Admins can update pos_stores" ON public.pos_stores;
DROP POLICY IF EXISTS "Store owners can update their store" ON public.pos_stores;

CREATE POLICY "Admins can update pos_stores"
ON public.pos_stores
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Store owners can update their store except is_active"
ON public.pos_stores
FOR UPDATE
USING (
  has_role(auth.uid(), 'store_owner'::app_role) 
  AND pos_tax_id = get_user_pos_tax_id(auth.uid())
)
WITH CHECK (
  has_role(auth.uid(), 'store_owner'::app_role) 
  AND pos_tax_id = get_user_pos_tax_id(auth.uid())
  -- ตรวจสอบว่าไม่ได้แก้ไข is_active
  AND is_active = (SELECT is_active FROM pos_stores WHERE id = pos_stores.id)
);