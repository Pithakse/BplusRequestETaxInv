-- Function to get POS store summary with invoice statistics
CREATE OR REPLACE FUNCTION get_pos_store_summary(
  p_pos_tax_id TEXT DEFAULT NULL,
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
    ps.pos_tax_id,
    ps.store_name,
    ps.branch_number,
    ps.branch_name,
    COUNT(ir.id)::BIGINT as total_invoices,
    COALESCE(SUM(ir.amount), 0)::NUMERIC as total_amount,
    COUNT(DISTINCT ir.buyer_id)::BIGINT as total_unique_buyers,
    COUNT(CASE WHEN ir.status = 'pending' THEN 1 END)::BIGINT as pending_count,
    COUNT(CASE WHEN ir.status = 'completed' THEN 1 END)::BIGINT as completed_count,
    COUNT(CASE WHEN ir.status = 'cancelled' THEN 1 END)::BIGINT as cancelled_count
  FROM pos_stores ps
  LEFT JOIN invoice_requests ir ON ps.pos_tax_id = ir.pos_tax_id
    AND (p_start_date IS NULL OR ir.invoice_date >= p_start_date)
    AND (p_end_date IS NULL OR ir.invoice_date <= p_end_date)
  WHERE 
    ps.is_active = true
    AND (p_pos_tax_id IS NULL OR ps.pos_tax_id = p_pos_tax_id)
  GROUP BY ps.pos_tax_id, ps.store_name, ps.branch_number, ps.branch_name
  ORDER BY COUNT(ir.id) DESC;
END;
$$;