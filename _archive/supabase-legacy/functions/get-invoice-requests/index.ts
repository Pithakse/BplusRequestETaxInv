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

// Helper function to format Thai address
function formatThaiAddress(addr: {
  addressLine?: string;
  villageNo?: string;
  road?: string;
  subDistrict?: string;
  district?: string;
  province?: string;
  zipCode?: string;
}): string {
  const parts: string[] = [];
  
  if (addr.addressLine) parts.push(addr.addressLine);
  if (addr.villageNo) parts.push(`หมู่ ${addr.villageNo}`);
  if (addr.road) parts.push(`ถ.${addr.road}`);
  if (addr.subDistrict) parts.push(`ต.${addr.subDistrict}`);
  if (addr.district) parts.push(`อ.${addr.district}`);
  if (addr.province) parts.push(`จ.${addr.province}`);
  if (addr.zipCode) parts.push(addr.zipCode);
  
  return parts.join(' ');
}

// Helper function to get buyer display name
function getBuyerDisplayName(buyer: any): string {
  if (buyer.entity_type === 'individual') {
    return buyer.full_name || 'บุคคลธรรมดา';
  }
  
  let displayName = buyer.company_name || 'บริษัท';
  if (buyer.branch_name && buyer.branch_number) {
    displayName += ` (${buyer.branch_name} - สาขา ${buyer.branch_number})`;
  } else if (buyer.branch_number) {
    displayName += ` (สาขา ${buyer.branch_number})`;
  }
  return displayName;
}

// Helper function to get buyer tax ID
function getBuyerTaxId(buyer: any): string {
  if (buyer.entity_type === 'individual') {
    return buyer.citizen_id || '';
  }
  return buyer.company_tax_id || '';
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
    const status = url.searchParams.get('status');
    const posTaxId = url.searchParams.get('posTaxId');
    const branchNo = url.searchParams.get('branchNo');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const buyerTaxId = url.searchParams.get('buyerTaxId');
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '50'), 100);
    const offset = (page - 1) * limit;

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

    console.log('📋 Get Invoice Requests - User:', claimsData.user.email);
    console.log('📋 Get Invoice Requests - Filters:', {
      status, posTaxId, branchNo, startDate, endDate, buyerTaxId, page, limit
    });

    // Build the query
    let query = supabase
      .from('invoice_requests')
      .select(`
        *,
        buyer_profiles (*),
        pos_stores (*)
      `, { count: 'exact' });

    // Apply filters
    if (status) {
      query = query.eq('status', status);
    }
    if (posTaxId) {
      query = query.eq('pos_tax_id', posTaxId);
    }
    if (branchNo) {
      query = query.eq('branch_no', branchNo);
    }
    if (startDate) {
      query = query.gte('invoice_date', startDate);
    }
    if (endDate) {
      query = query.lte('invoice_date', endDate);
    }

    // Apply pagination and ordering
    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      console.error('❌ Query error:', error);
      return problemResponse(req, {
        status: 500,
        title: 'Database Query Error',
        detail: error.message || 'An unexpected error occurred while querying invoice requests.',
        type: 'https://example.com/errors/database-query-error'
      });
    }

    // Filter by buyer tax ID if specified (needs post-processing)
    let filteredData = data || [];
    if (buyerTaxId && filteredData.length > 0) {
      filteredData = filteredData.filter((invoice: any) => {
        const buyer = invoice.buyer_profiles;
        if (!buyer) return false;
        if (buyer.entity_type === 'individual') {
          return buyer.citizen_id === buyerTaxId;
        }
        return buyer.company_tax_id === buyerTaxId;
      });
    }

    // Transform the data
    const transformedData = filteredData.map((invoice: any) => {
      const buyer = invoice.buyer_profiles;
      const store = invoice.pos_stores;

      // Format buyer data
      const buyerData = buyer ? {
        entityType: buyer.entity_type,
        fullName: buyer.full_name,
        citizenId: buyer.citizen_id,
        companyName: buyer.company_name,
        companyTaxId: buyer.company_tax_id,
        branchNumber: buyer.branch_number,
        branchName: buyer.branch_name,
        addressLine: buyer.address_line,
        villageNo: buyer.village_no,
        road: buyer.road,
        subDistrict: buyer.sub_district,
        district: buyer.district,
        province: buyer.province,
        zipCode: buyer.zip_code,
        phone: buyer.phone,
        email: buyer.email
      } : null;

      const formattedBuyerAddress = buyer ? formatThaiAddress({
        addressLine: buyer.address_line,
        villageNo: buyer.village_no,
        road: buyer.road,
        subDistrict: buyer.sub_district,
        district: buyer.district,
        province: buyer.province,
        zipCode: buyer.zip_code
      }) : '';

      // Format store data
      const storeData = store ? {
        posTaxId: store.pos_tax_id,
        branchNo: store.branch_number,
        storeName: store.store_name,
        branchName: store.branch_name,
        addressLine: store.address_line,
        villageNo: store.village_no,
        road: store.road,
        subDistrict: store.sub_district,
        district: store.district,
        province: store.province,
        zipCode: store.zip_code,
        phone: store.phone,
        email: store.email
      } : null;

      const formattedStoreAddress = store ? formatThaiAddress({
        addressLine: store.address_line,
        villageNo: store.village_no,
        road: store.road,
        subDistrict: store.sub_district,
        district: store.district,
        province: store.province,
        zipCode: store.zip_code
      }) : '';

      return {
        id: invoice.id,
        shortInvoiceNo: invoice.short_invoice_no,
        branchNo: invoice.branch_no,
        invoiceDate: invoice.invoice_date,
        amount: invoice.amount,
        totalAmount: invoice.total_amount,
        status: invoice.status,
        channel: invoice.channel,
        pdfUrl: invoice.pdf_url,
        createdAt: invoice.created_at,
        updatedAt: invoice.updated_at,
        
        // Buyer information
        buyer: buyerData,
        formattedBuyerAddress,
        buyerDisplayName: buyer ? getBuyerDisplayName(buyer) : '',
        buyerTaxId: buyer ? getBuyerTaxId(buyer) : '',
        
        // Store information
        store: storeData,
        formattedStoreAddress
      };
    });

    const totalCount = buyerTaxId ? filteredData.length : (count || 0);
    const totalPages = Math.ceil(totalCount / limit);

    console.log(`✅ Returned ${transformedData.length} invoice requests`);

    return new Response(
      JSON.stringify({
        success: true,
        data: transformedData,
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages
        },
        filters: {
          status: status || null,
          posTaxId: posTaxId || null,
          branchNo: branchNo || null,
          startDate: startDate || null,
          endDate: endDate || null,
          buyerTaxId: buyerTaxId || null
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Error in get-invoice-requests:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return problemResponse(req, {
      status: 500,
      title: 'Internal Server Error',
      detail: message,
      type: 'https://example.com/errors/internal-server-error'
    });
  }
});