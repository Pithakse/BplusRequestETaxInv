import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RD_VAT_SERVICE_URL = 'https://rdws.rd.go.th/serviceRD3/vatserviceRD3.asmx';
const RD_USERNAME = 'anonymous';
const RD_PASSWORD = 'anonymous';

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
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { taxId, branchNumber } = await req.json();

    // Validate tax ID format (must be exactly 13 digits)
    if (!taxId || !/^\d{13}$/.test(taxId)) {
      return problemResponse(req, {
        status: 400,
        title: 'Invalid Tax ID',
        detail: 'รูปแบบเลขประจำตัวผู้เสียภาษีไม่ถูกต้อง กรุณากรอกตัวเลข 13 หลัก',
        type: 'https://example.com/errors/invalid-tax-id',
        errors: {
          taxId: ['Tax ID must be exactly 13 digits.']
        }
      });
    }

    // Create SOAP envelope
    const soapEnvelope = `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
               xmlns:xsd="http://www.w3.org/2001/XMLSchema" 
               xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <Service xmlns="http://rdws.rd.go.th/">
      <username>${RD_USERNAME}</username>
      <password>${RD_PASSWORD}</password>
      <TIN>${taxId}</TIN>
      <Name></Name>
      <ProvinceCode>0</ProvinceCode>
      <BranchNumber>${branchNumber === '00000' ? '0' : branchNumber}</BranchNumber>
      <AmphurCode>0</AmphurCode>
    </Service>
  </soap:Body>
</soap:Envelope>`;

    console.log('Calling RD VAT Service for TIN:', taxId, 'Branch:', branchNumber);

    // Retry logic for unreliable RD API
    let lastError: Error | null = null;
    let xmlText = '';
    const maxRetries = 2; // Reduce to 2 retries (total 2 attempts)
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Attempt ${attempt}/${maxRetries} to call RD API`);
        
        // Create an AbortController for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout (reduced)
        
        const response = await fetch(RD_VAT_SERVICE_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'text/xml; charset=utf-8',
            'SOAPAction': 'http://rdws.rd.go.th/Service',
            'Connection': 'close' // Important for problematic servers
          },
          body: soapEnvelope,
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);

        if (!response.ok) {
          const statusText = response.statusText || 'Unknown error';
          console.error(`RD API response not OK (attempt ${attempt}):`, response.status, statusText);
          lastError = new Error(`RD API returned status ${response.status}`);
          
          // On 4xx errors (client errors), don't retry
          if (response.status >= 400 && response.status < 500) {
            console.log('Client error detected, not retrying');
            break;
          }
          
          // On 5xx errors (server errors), retry with delay
          if (attempt < maxRetries) {
            const delay = 1500 * attempt; // 1.5s, 3s
            console.log(`Server error, waiting ${delay}ms before retry`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
          
          // Last attempt failed
          console.log('All retry attempts exhausted');
          break;
        } else {
          xmlText = await response.text();
          console.log('Successfully received XML response from RD API');
          lastError = null;
          break;
        }
      } catch (fetchError) {
        const error = fetchError as Error;
        const errorMsg = error.name === 'AbortError' ? 'Request timeout' : error.message;
        console.error(`Attempt ${attempt} failed:`, errorMsg);
        lastError = error;
        
        // Wait before retry (exponential backoff)
        if (attempt < maxRetries) {
          const delay = 1500 * attempt;
          console.log(`Network error, waiting ${delay}ms before retry`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    // If all retries failed
    if (lastError || !xmlText) {
      console.error('All retry attempts failed. Last error:', lastError?.message);
      return problemResponse(req, {
        status: 503,
        title: 'External Service Unavailable',
        detail: 'ไม่สามารถเชื่อมต่อกับระบบกรมสรรพากรได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
        type: 'https://example.com/errors/rd-service-unavailable',
        errors: {
          technicalError: lastError?.message || 'No response received',
          suggestion: 'ระบบกรมสรรพากรอาจมีปัญหาชั่วคราว หรือคุณสามารถกรอกข้อมูลด้วยตนเองได้'
        }
      });
    }
    console.log('Received XML response from RD API');

    // Parse XML response using Deno's XMLParser
    // Note: We'll use regex parsing since Deno doesn't have DOMParser
    // This is acceptable for the structured SOAP response from RD

    // Check for SOAP Fault
    if (xmlText.includes('soap:Fault')) {
      console.error('SOAP Fault in response');
      return problemResponse(req, {
        status: 400,
        title: 'SOAP Fault',
        detail: 'RD VAT service returned a SOAP fault.',
        type: 'https://example.com/errors/rd-soap-fault'
      });
    }

    // Check if ServiceResult exists
    if (!xmlText.includes('ServiceResult')) {
      console.log('No ServiceResult found in response');
      return problemResponse(req, {
        status: 404,
        title: 'No Data Found',
        detail: 'ไม่พบข้อมูลจากระบบกรมสรรพากร',
        type: 'https://example.com/errors/rd-no-data'
      });
    }

    // Extract data using regex patterns
    const extractValue = (tag: string): string => {
      const regex = new RegExp(`<${tag}>.*?<anyType[^>]*>([^<]*)</anyType>`, 's');
      const match = xmlText.match(regex);
      return match ? match[1].trim() : '';
    };

    const data: Record<string, string> = {
      NID: extractValue('NID'),
      BranchNumber: extractValue('BranchNumber'),
      BranchTitle: extractValue('BranchTitle'),
      BranchName: extractValue('BranchName'),
      HouseNumber: extractValue('HouseNumber'),
      MooNumber: extractValue('MooNumber'),
      VillageName: extractValue('VillageName'),
      BuildingName: extractValue('BuildingName'),
      RoomNumber: extractValue('RoomNumber'),
      FloorNumber: extractValue('FloorNumber'),
      SoiName: extractValue('SoiName'),
      StreetName: extractValue('StreetName'),
      ThumbolName: extractValue('ThumbolName'),
      AmphurName: extractValue('AmphurName'),
      ProvinceName: extractValue('ProvinceName'),
      PostCode: extractValue('PostCode'),
      BusinessFirstDate: extractValue('BusinessFirstDate')
    };

    // Check for required data
    if (!data.NID) {
      console.log('No NID (Tax ID) found in response - company may not exist');
      return problemResponse(req, {
        status: 404,
        title: 'Company Not Found',
        detail: 'Company not found or not registered for VAT.',
        type: 'https://example.com/errors/company-not-found'
      });
    }

    console.log('Successfully parsed RD data');

    // Handle branch information
    const branchNum = data['BranchNumber'] || '00000';
    const branchTitle = data['BranchTitle'] || '';
    const branchName = data['BranchName'] || '';
    
    // Build full name
    let fullName = '';
    if (branchTitle) fullName += branchTitle;
    if (branchName) fullName += (fullName ? ' ' : '') + branchName;

    // Build full address
    const addressParts = [
      data['HouseNumber'] ? `เลขที่ ${data['HouseNumber']}` : '',
      data['MooNumber'] ? `หมู่ ${data['MooNumber']}` : '',
      data['VillageName'] ? `${data['VillageName']}` : '',
      data['BuildingName'] ? `${data['BuildingName']}` : '',
      data['RoomNumber'] ? `ห้อง ${data['RoomNumber']}` : '',
      data['FloorNumber'] ? `ชั้น ${data['FloorNumber']}` : '',
      data['SoiName'] ? `ซอย${data['SoiName']}` : '',
      data['StreetName'] ? `ถนน${data['StreetName']}` : '',
    ].filter(p => p).join(' ');

    // Map to CompanyRegistrationInfo format
    const province = data['ProvinceName'] || '';
    let district = data['AmphurName'] || '';
    
    // Normalize district name for Bangkok - remove "เขต" prefix to match thailand-geography.json
    if (province === 'กรุงเทพมหานคร' && district.startsWith('เขต')) {
      district = district.replace(/^เขต/, '');
    }
    
    const result = {
      companyTaxId: data['NID'],
      companyName: fullName || data['BranchTitle'] || '',
      branchNumber: branchNum.padStart(5, '0'),
      branchName: branchNum === '0' || branchNum === '00000' ? 'สำนักงานใหญ่' : fullName,
      addressLine: addressParts,
      villageNo: data['MooNumber'] || '',
      road: data['StreetName'] || '',
      subDistrict: data['ThumbolName'] || '',
      district: district,
      province: province,
      zipCode: data['PostCode'] || '',
      registrationDate: data['BusinessFirstDate'] || ''
    };

    return new Response(
      JSON.stringify(result),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in rd-vat-lookup function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return problemResponse(req, {
      status: 500,
      title: 'Internal Server Error',
      detail: errorMessage,
      type: 'https://example.com/errors/internal-server-error'
    });
  }
});
