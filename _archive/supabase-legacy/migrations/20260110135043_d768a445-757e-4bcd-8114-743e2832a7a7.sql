-- Update get_pos_store_summary to include branch_number filter
DROP FUNCTION IF EXISTS get_pos_store_summary(TEXT, DATE, DATE);

CREATE OR REPLACE FUNCTION get_pos_store_summary(
  p_pos_tax_id TEXT DEFAULT NULL,
  p_branch_number TEXT DEFAULT NULL,
  p_start_date DATE DEFAULT NULL,
  p_end_date DATE DEFAULT NULL
)
RETURNS TABLE (
  pos_tax_id TEXT,
  store_name TEXT,
  branch_number TEXT,
  branch_name TEXT,
  total_invoices BIGINT,
  total_amount NUMERIC,
  total_unique_buyers BIGINT,
  pending_count BIGINT,
  completed_count BIGINT,
  cancelled_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ps.pos_tax_id::TEXT,
    ps.store_name::TEXT,
    ps.branch_number::TEXT,
    ps.branch_name::TEXT,
    COUNT(ir.id)::BIGINT as total_invoices,
    COALESCE(SUM(ir.total_amount), 0)::NUMERIC as total_amount,
    COUNT(DISTINCT ir.buyer_id)::BIGINT as total_unique_buyers,
    COUNT(CASE WHEN ir.status = 'pending' THEN 1 END)::BIGINT as pending_count,
    COUNT(CASE WHEN ir.status = 'completed' THEN 1 END)::BIGINT as completed_count,
    COUNT(CASE WHEN ir.status = 'cancelled' THEN 1 END)::BIGINT as cancelled_count
  FROM pos_stores ps
  LEFT JOIN invoice_requests ir ON ir.pos_store_id = ps.id
    AND (p_start_date IS NULL OR ir.invoice_date >= p_start_date)
    AND (p_end_date IS NULL OR ir.invoice_date <= p_end_date)
  WHERE 
    (p_pos_tax_id IS NULL OR ps.pos_tax_id = p_pos_tax_id)
    AND (p_branch_number IS NULL OR ps.branch_number = p_branch_number)
  GROUP BY ps.id, ps.pos_tax_id, ps.store_name, ps.branch_number, ps.branch_name
  ORDER BY ps.store_name, ps.branch_number;
END;
$$;

-- Create new function for daily summary
CREATE OR REPLACE FUNCTION get_pos_store_summary_daily(
  p_pos_tax_id TEXT DEFAULT NULL,
  p_branch_number TEXT DEFAULT NULL,
  p_start_date DATE DEFAULT NULL,
  p_end_date DATE DEFAULT NULL
)
RETURNS TABLE (
  summary_date DATE,
  pos_tax_id TEXT,
  store_name TEXT,
  branch_number TEXT,
  branch_name TEXT,
  total_invoices BIGINT,
  total_amount NUMERIC,
  total_unique_buyers BIGINT,
  pending_count BIGINT,
  completed_count BIGINT,
  cancelled_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ir.invoice_date::DATE as summary_date,
    ps.pos_tax_id::TEXT,
    ps.store_name::TEXT,
    ps.branch_number::TEXT,
    ps.branch_name::TEXT,
    COUNT(ir.id)::BIGINT as total_invoices,
    COALESCE(SUM(ir.total_amount), 0)::NUMERIC as total_amount,
    COUNT(DISTINCT ir.buyer_id)::BIGINT as total_unique_buyers,
    COUNT(CASE WHEN ir.status = 'pending' THEN 1 END)::BIGINT as pending_count,
    COUNT(CASE WHEN ir.status = 'completed' THEN 1 END)::BIGINT as completed_count,
    COUNT(CASE WHEN ir.status = 'cancelled' THEN 1 END)::BIGINT as cancelled_count
  FROM pos_stores ps
  INNER JOIN invoice_requests ir ON ir.pos_store_id = ps.id
  WHERE 
    (p_pos_tax_id IS NULL OR ps.pos_tax_id = p_pos_tax_id)
    AND (p_branch_number IS NULL OR ps.branch_number = p_branch_number)
    AND (p_start_date IS NULL OR ir.invoice_date >= p_start_date)
    AND (p_end_date IS NULL OR ir.invoice_date <= p_end_date)
  GROUP BY ir.invoice_date, ps.id, ps.pos_tax_id, ps.store_name, ps.branch_number, ps.branch_name
  ORDER BY ir.invoice_date DESC, ps.store_name, ps.branch_number;
END;
$$;