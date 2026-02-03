-- Drop the old unique constraint
ALTER TABLE public.user_roles 
DROP CONSTRAINT IF EXISTS user_roles_user_id_role_key;

-- Add new unique constraint that includes pos_tax_id
ALTER TABLE public.user_roles 
ADD CONSTRAINT user_roles_user_id_role_pos_tax_id_key 
UNIQUE (user_id, role, pos_tax_id);