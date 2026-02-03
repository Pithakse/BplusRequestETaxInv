-- Drop and recreate the get_pos_store_summary function with correct column name
CREATE OR REPLACE FUNCTION public.get_pos_store_summary(
    p_pos_tax_id text DEFAULT NULL,
    p_branch_number text DEFAULT NULL,
    p_start_date text DEFAULT NULL,
    p_end_date text DEFAULT NULL
)
RETURNS TABLE (
    pos_tax_id text,
    store_name text,
    branch_number text,
    branch_name text,
    total_invoices bigint,
    total_amount numeric,
    total_unique_buyers bigint,
    pending_count bigint,
    completed_count bigint,
    cancelled_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ps.pos_tax_id,
        ps.store_name,
        ps.branch_number,
        ps.branch_name,
        COUNT(ir.id)::bigint AS total_invoices,
        COALESCE(SUM(ir.amount), 0) AS total_amount,
        COUNT(DISTINCT ir.buyer_id)::bigint AS total_unique_buyers,
        COUNT(CASE WHEN ir.status = 'pending' THEN 1 END)::bigint AS pending_count,
        COUNT(CASE WHEN ir.status = 'completed' THEN 1 END)::bigint AS completed_count,
        COUNT(CASE WHEN ir.status = 'cancelled' THEN 1 END)::bigint AS cancelled_count
    FROM pos_stores ps
    LEFT JOIN invoice_requests ir ON ir.pos_tax_id = ps.pos_tax_id 
        AND ir.branch_no = ps.branch_number
        AND (p_start_date IS NULL OR ir.invoice_date >= p_start_date::date)
        AND (p_end_date IS NULL OR ir.invoice_date <= p_end_date::date)
    WHERE ps.is_active = true
        AND (p_pos_tax_id IS NULL OR ps.pos_tax_id = p_pos_tax_id)
        AND (p_branch_number IS NULL OR ps.branch_number = p_branch_number)
    GROUP BY ps.pos_tax_id, ps.store_name, ps.branch_number, ps.branch_name
    ORDER BY ps.store_name, ps.branch_number;
END;
$$;

-- Drop and recreate the get_pos_store_summary_daily function with correct column name
CREATE OR REPLACE FUNCTION public.get_pos_store_summary_daily(
    p_pos_tax_id text DEFAULT NULL,
    p_branch_number text DEFAULT NULL,
    p_start_date text DEFAULT NULL,
    p_end_date text DEFAULT NULL
)
RETURNS TABLE (
    summary_date date,
    pos_tax_id text,
    store_name text,
    branch_number text,
    branch_name text,
    total_invoices bigint,
    total_amount numeric,
    total_unique_buyers bigint,
    pending_count bigint,
    completed_count bigint,
    cancelled_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ir.invoice_date AS summary_date,
        ps.pos_tax_id,
        ps.store_name,
        ps.branch_number,
        ps.branch_name,
        COUNT(ir.id)::bigint AS total_invoices,
        COALESCE(SUM(ir.amount), 0) AS total_amount,
        COUNT(DISTINCT ir.buyer_id)::bigint AS total_unique_buyers,
        COUNT(CASE WHEN ir.status = 'pending' THEN 1 END)::bigint AS pending_count,
        COUNT(CASE WHEN ir.status = 'completed' THEN 1 END)::bigint AS completed_count,
        COUNT(CASE WHEN ir.status = 'cancelled' THEN 1 END)::bigint AS cancelled_count
    FROM invoice_requests ir
    JOIN pos_stores ps ON ir.pos_tax_id = ps.pos_tax_id 
        AND ir.branch_no = ps.branch_number
    WHERE ps.is_active = true
        AND (p_pos_tax_id IS NULL OR ps.pos_tax_id = p_pos_tax_id)
        AND (p_branch_number IS NULL OR ps.branch_number = p_branch_number)
        AND (p_start_date IS NULL OR ir.invoice_date >= p_start_date::date)
        AND (p_end_date IS NULL OR ir.invoice_date <= p_end_date::date)
    GROUP BY ir.invoice_date, ps.pos_tax_id, ps.store_name, ps.branch_number, ps.branch_name
    ORDER BY ir.invoice_date DESC, ps.store_name, ps.branch_number;
END;
$$;