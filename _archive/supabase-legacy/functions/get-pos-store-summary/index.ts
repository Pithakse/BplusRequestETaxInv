import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type ProblemDetails = {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  errors?: Record<string, unknown>;
};

function buildProblem(req: Request, params: {
  status: number;
  title: string;
  detail: string;
  type?: string;
  errors?: Record<string, unknown>;
}): ProblemDetails {
  const url = new URL(req.url);

  return {
    type: params.type || 'about:blank',
    title: params.title,
    status: params.status,
    detail: params.detail,
    instance: url.pathname,
    ...(params.errors ? { errors: params.errors } : {})
  };
}

function problemResponse(req: Request, params: {
  status: number;
  title: string;
  detail: string;
  type?: string;
  errors?: Record<string, unknown>;
}): Response {
  const problem = buildProblem(req, params);
  return new Response(
    JSON.stringify(problem),
    {
      status: params.status,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/problem+json'
      }
    }
  );
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Only allow GET requests
    if (req.method !== 'GET') {
      return problemResponse(req, {
        status: 405,
        title: 'Method Not Allowed',
        detail: 'Only GET method is allowed for this endpoint.',
        type: 'https://example.com/errors/method-not-allowed'
      });
    }

    // Parse query parameters (camelCase per Naming Standard v1.0)
    const url = new URL(req.url);
    const posTaxId = url.searchParams.get('posTaxId');
    const branchNo = url.searchParams.get('branchNo');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const mode = url.searchParams.get('mode') || 'total'; // 'total' or 'daily'

    // Create Supabase client - require authentication
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return problemResponse(req, {
        status: 401,
        title: 'Unauthorized',
        detail: 'Authorization header with Bearer token is required.',
        type: 'https://example.com/errors/authorization-required'
      });
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Verify the token
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await supabase.auth.getUser(token);
    if (claimsError || !claimsData?.user) {
      console.error('❌ Auth error:', claimsError);
      return problemResponse(req, {
        status: 401,
        title: 'Invalid or Expired Token',
        detail: 'The provided access token is invalid or has expired.',
        type: 'https://example.com/errors/invalid-token'
      });
    }

    console.log('📊 Get POS Store Summary - User:', claimsData.user.email);
    console.log('📊 Get POS Store Summary - Filters:', { posTaxId, branchNo, startDate, endDate, mode });

    // Call the appropriate database function based on mode
    if (mode === 'daily') {
      // Daily mode: call get_pos_store_summary_daily
      const { data, error } = await supabase.rpc('get_pos_store_summary_daily', {
        p_pos_tax_id: posTaxId || null,
        p_branch_number: branchNo || null,
        p_start_date: startDate || null,
        p_end_date: endDate || null
      });

      if (error) {
        console.error('❌ RPC error:', error);
        return problemResponse(req, {
          status: 500,
          title: 'Database Function Error',
          detail: error.message || 'An unexpected error occurred while generating daily store summary.',
          type: 'https://example.com/errors/database-function-error'
        });
      }

      // Transform the data to camelCase (per Naming Standard v1.1)
      const transformedData = (data || []).map((row: any) => ({
        summaryDate: row.summary_date,
        posTaxId: row.pos_tax_id,
        storeName: row.store_name,
        branchNumber: row.branch_number,
        branchName: row.branch_name,
        totalInvoices: row.total_invoices,
        totalAmount: parseFloat(row.total_amount) || 0,
        totalUniqueBuyers: row.total_unique_buyers,
        statusBreakdown: {
          pending: row.pending_count,
          completed: row.completed_count,
          cancelled: row.cancelled_count
        }
      }));

      console.log(`✅ Returned daily summary for ${transformedData.length} records`);

      return new Response(
        JSON.stringify({
          success: true,
          mode: 'daily',
          data: transformedData,
          filters: {
            posTaxId: posTaxId || null,
            branchNo: branchNo || null,
            startDate: startDate || null,
            endDate: endDate || null
          }
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      // Total mode (default): call get_pos_store_summary
      const { data, error } = await supabase.rpc('get_pos_store_summary', {
        p_pos_tax_id: posTaxId || null,
        p_branch_number: branchNo || null,
        p_start_date: startDate || null,
        p_end_date: endDate || null
      });

      if (error) {
        console.error('❌ RPC error:', error);
        return problemResponse(req, {
          status: 500,
          title: 'Database Function Error',
          detail: error.message || 'An unexpected error occurred while generating total store summary.',
          type: 'https://example.com/errors/database-function-error'
        });
      }

      // Transform the data to camelCase
      const transformedData = (data || []).map((row: any) => ({
        posTaxId: row.pos_tax_id,
        storeName: row.store_name,
        branchNumber: row.branch_number,
        branchName: row.branch_name,
        totalInvoices: row.total_invoices,
        totalAmount: parseFloat(row.total_amount) || 0,
        totalUniqueBuyers: row.total_unique_buyers,
        statusBreakdown: {
          pending: row.pending_count,
          completed: row.completed_count,
          cancelled: row.cancelled_count
        }
      }));

      console.log(`✅ Returned total summary for ${transformedData.length} stores`);

      return new Response(
        JSON.stringify({
          success: true,
          mode: 'total',
          data: transformedData,
          filters: {
            posTaxId: posTaxId || null,
            branchNo: branchNo || null,
            startDate: startDate || null,
            endDate: endDate || null
          }
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('❌ Error in get-pos-store-summary:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return problemResponse(req, {
      status: 500,
      title: 'Internal Server Error',
      detail: message,
      type: 'https://example.com/errors/internal-server-error'
    });
  }
});