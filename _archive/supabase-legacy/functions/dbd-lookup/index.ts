import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const DBD_OPEN_API_URL = 'https://openapi.dbd.go.th/api/v1/juristic_person';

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

// Retry configuration
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000; // 1 second

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry(url: string, options: RequestInit, retries = MAX_RETRIES): Promise<Response> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      console.log(`🔄 Attempt ${attempt + 1}/${retries} for DBD API`);
      const response = await fetch(url, options);
      
      // If successful or 404 (not found), return immediately
      if (response.ok || response.status === 404) {
        return response;
      }
      
      // If 503 (service unavailable) or 5xx, retry
      if (response.status >= 500) {
        console.log(`⚠️ Server error ${response.status}, will retry...`);
        lastError = new Error(`Server error: ${response.status}`);
        
        if (attempt < retries - 1) {
          const delay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
          console.log(`⏳ Waiting ${delay}ms before retry...`);
          await sleep(delay);
          continue;
        }
      }
      
      // For other errors, return the response
      return response;
    } catch (error) {
      console.error(`❌ Fetch error on attempt ${attempt + 1}:`, error);
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt < retries - 1) {
        const delay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
        console.log(`⏳ Waiting ${delay}ms before retry...`);
        await sleep(delay);
      }
    }
  }
  
  throw lastError || new Error('Max retries exceeded');
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { juristicId } = await req.json();

    if (!juristicId || juristicId.length !== 13) {
      return problemResponse(req, {
        status: 400,
        title: 'Invalid Juristic ID',
        detail: 'Invalid juristic ID format - must be 13 digits',
        type: 'https://example.com/errors/invalid-juristic-id',
        errors: {
          juristicId: ['Juristic ID must be exactly 13 digits.']
        }
      });
    }

    console.log('Calling DBD Open API for Juristic ID:', juristicId);

    // Call DBD Open API with retry logic
    const response = await fetchWithRetry(`${DBD_OPEN_API_URL}/${juristicId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });

    if (response.status === 404) {
      console.log('Company not found in DBD registry');
      return problemResponse(req, {
        status: 404,
        title: 'Company Not Found',
        detail: 'Company not found in DBD registry.',
        type: 'https://example.com/errors/company-not-found'
      });
    }

    if (!response.ok) {
      console.error('DBD API response not OK after retries:', response.status);
      return problemResponse(req, {
        status: 503,
        title: 'DBD API Error',
        detail: 'ไม่สามารถเชื่อมต่อกับระบบกรมพัฒนาธุรกิจการค้าได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
        type: 'https://example.com/errors/dbd-api-error',
        errors: {
          status: response.status,
          retryable: true
        }
      });
    }

    const dbdData = await response.json();
    console.log('Successfully retrieved data from DBD Open API');
    
    // Check if response has the expected structure
    if (!dbdData.data || !Array.isArray(dbdData.data) || dbdData.data.length === 0) {
      console.log('⚠️ DBD API returned no data');
      return problemResponse(req, {
        status: 404,
        title: 'Company Not Found',
        detail: 'ไม่พบข้อมูลบริษัท',
        type: 'https://example.com/errors/company-not-found'
      });
    }

    // Extract the organization data from the nested structure
    const orgData = dbdData.data[0]['cd:OrganizationJuristicPerson'];
    const addressData = orgData['cd:OrganizationJuristicAddress']?.['cr:AddressType'];
    
    console.log('✅ Company found:', orgData['cd:OrganizationJuristicNameTH']);

    // Transform DBD response to CompanyRegistrationInfo format
    const province = addressData?.['cd:CountrySubDivision']?.['cr:CountrySubDivisionTextTH'] || '';
    let district = addressData?.['cd:City']?.['cr:CityTextTH'] || '';
    
    // Normalize district name for Bangkok - remove "เขต" prefix to match thailand-geography.json
    if (province === 'กรุงเทพมหานคร' && district.startsWith('เขต')) {
      district = district.replace(/^เขต/, '');
    }
    
    const result = {
      companyTaxId: orgData['cd:OrganizationJuristicID'] || juristicId,
      companyName: orgData['cd:OrganizationJuristicNameTH'] || '',
      branchNumber: '00000', // DBD only provides head office data
      branchName: orgData['cd:OrganizationJuristicBranchName'] || 'สำนักงานใหญ่',
      addressLine: [
        addressData?.['cd:Address'] || '',
        addressData?.['cd:Building'] || ''
      ].filter(p => p).join(' ').trim(),
      villageNo: addressData?.['cd:Moo'] || '',
      road: addressData?.['cd:Road'] || '',
      subDistrict: addressData?.['cd:CitySubDivision']?.['cr:CitySubDivisionTextTH'] || '',
      district: district,
      province: province,
      zipCode: '', // DBD API doesn't provide postal code directly
      registrationDate: orgData['cd:OrganizationJuristicRegisterDate'] || ''
    };

    // Validate that we have a valid company name
    if (!result.companyName || result.companyName.trim() === '') {
      console.log('⚠️ DBD API returned empty company name for:', juristicId);
      return problemResponse(req, {
        status: 404,
        title: 'Company Not Found',
        detail: 'ไม่พบข้อมูลบริษัท',
        type: 'https://example.com/errors/company-not-found',
        errors: {
          companyName: null
        }
      });
    }

    return new Response(
      JSON.stringify(result),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in dbd-lookup function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return problemResponse(req, {
      status: 500,
      title: 'Internal Server Error',
      detail: errorMessage,
      type: 'https://example.com/errors/internal-server-error',
      errors: {
        retryable: true
      }
    });
  }
});
