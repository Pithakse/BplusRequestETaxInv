const express = require('express');
const crypto = require('crypto');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

// =========================
// DBD Open API (Head Office)
// =========================

const DBD_OPEN_API_URL = process.env.DBD_OPEN_API_URL || 'https://openapi.dbd.go.th/api/v1/juristic_person';
const DBD_API_KEY = process.env.DBD_API_KEY || '';

// Helper: sleep (for retries)
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Helper: fetch with retry for DBD
async function fetchWithRetry(url, options, retries = 3, initialDelay = 1000) {
  let lastError = null;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await fetch(url, options);

      // If successful or 404 (not found), return immediately
      if (response.ok || response.status === 404) {
        return response;
      }

      // Retry for 5xx
      if (response.status >= 500 && attempt < retries - 1) {
        lastError = new Error(`Server error: ${response.status}`);
        const delay = initialDelay * Math.pow(2, attempt);
        await sleep(delay);
        continue;
      }

      // Other errors: return response
      return response;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < retries - 1) {
        const delay = initialDelay * Math.pow(2, attempt);
        await sleep(delay);
      }
    }
  }

  throw lastError || new Error('Max retries exceeded');
}

/**
 * POST /api/registry/dbd-lookup
 * Lookup head-office company information from DBD Open API
 * Request body: { juristicId: string } (13 digits)
 */
router.post('/dbd-lookup', async (req, res) => {
  const { juristicId } = req.body || {};

  if (!juristicId || !/^\d{13}$/.test(juristicId)) {
    return sendProblem(res, {
      req,
      status: 400,
      type: 'https://example.com/errors/invalid-juristic-id',
      title: 'Invalid Juristic ID',
      detail: 'Invalid juristic ID format - must be 13 digits',
      errors: {
        juristicId: ['Juristic ID must be exactly 13 digits.']
      }
    });
  }

  try {
    const headers = { Accept: 'application/json' };
    if (DBD_API_KEY && String(DBD_API_KEY).trim()) {
      headers['Apikey'] = String(DBD_API_KEY).trim();
    }
    const response = await fetchWithRetry(`${DBD_OPEN_API_URL}/${juristicId}`, {
      method: 'GET',
      headers
    });

    if (response.status === 404) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/company-not-found',
        title: 'Company Not Found',
        detail: 'Company not found in DBD registry.'
      });
    }

    if (!response.ok) {
      return sendProblem(res, {
        req,
        status: 503,
        type: 'https://example.com/errors/dbd-api-error',
        title: 'DBD API Error',
        detail: 'ไม่สามารถเชื่อมต่อกับระบบกรมพัฒนาธุรกิจการค้าได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง'
      });
    }

    const dbdData = await response.json();

    if (!dbdData.data || !Array.isArray(dbdData.data) || dbdData.data.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/company-not-found',
        title: 'Company Not Found',
        detail: 'ไม่พบข้อมูลบริษัท'
      });
    }

    const orgData = dbdData.data[0]['cd:OrganizationJuristicPerson'];
    const addressData = orgData['cd:OrganizationJuristicAddress']?.['cr:AddressType'];

    const province =
      addressData?.['cd:CountrySubDivision']?.['cr:CountrySubDivisionTextTH'] || '';
    let district =
      addressData?.['cd:City']?.['cr:CityTextTH'] || '';

    // Normalize district name for Bangkok - remove "เขต" prefix
    if (province === 'กรุงเทพมหานคร' && district.startsWith('เขต')) {
      district = district.replace(/^เขต/, '');
    }

    const result = {
      companyTaxId: orgData['cd:OrganizationJuristicID'] || juristicId,
      companyName: orgData['cd:OrganizationJuristicNameTH'] || '',
      branchNumber: '00000',
      branchName: orgData['cd:OrganizationJuristicBranchName'] || 'สำนักงานใหญ่',
      addressLine: [
        addressData?.['cd:Address'] || '',
        addressData?.['cd:Building'] || ''
      ]
        .filter(Boolean)
        .join(' ')
        .trim(),
      villageNo: addressData?.['cd:Moo'] || '',
      road: addressData?.['cd:Road'] || '',
      subDistrict:
        addressData?.['cd:CitySubDivision']?.['cr:CitySubDivisionTextTH'] || '',
      district,
      province,
      zipCode: '',
      registrationDate: orgData['cd:OrganizationJuristicRegisterDate'] || ''
    };

    if (!result.companyName || result.companyName.trim() === '') {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/company-not-found',
        title: 'Company Not Found',
        detail: 'ไม่พบข้อมูลบริษัท',
        errors: {
          companyName: null
        }
      });
    }

    return res.json(result);
  } catch (error) {
    console.error('DBD lookup error:', error);
    return sendProblem(res, {
      req,
      status: 500,
      type: 'https://example.com/errors/internal-server-error',
      title: 'Internal Server Error',
      detail:
        error instanceof Error ? error.message : 'An unexpected error occurred while calling DBD API.'
    });
  }
});

// =========================
// RD VAT SOAP Service
// =========================

const RD_VAT_SERVICE_URL = process.env.RD_VAT_SERVICE_URL || 'https://rdws.rd.go.th/serviceRD3/vatserviceRD3.asmx';
const RD_USERNAME = process.env.RD_USERNAME || 'anonymous';
const RD_PASSWORD = process.env.RD_PASSWORD || 'anonymous';

/**
 * POST /api/registry/rd-vat-lookup
 * Lookup VAT registration from RD (Revenue Department)
 * Request body: { taxId: string, branchNumber: string }
 */
router.post('/rd-vat-lookup', async (req, res) => {
  const { taxId, branchNumber } = req.body || {};

  if (!taxId || !/^\d{13}$/.test(taxId)) {
    return sendProblem(res, {
      req,
      status: 400,
      type: 'https://example.com/errors/invalid-tax-id',
      title: 'Invalid Tax ID',
      detail: 'รูปแบบเลขประจำตัวผู้เสียภาษีไม่ถูกต้อง กรุณากรอกตัวเลข 13 หลัก',
      errors: {
        taxId: ['Tax ID must be exactly 13 digits.']
      }
    });
  }

  const branch = branchNumber === '00000' ? '0' : branchNumber || '0';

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
      <BranchNumber>${branch}</BranchNumber>
      <AmphurCode>0</AmphurCode>
    </Service>
  </soap:Body>
</soap:Envelope>`;

  try {
    let lastError = null;
    let xmlText = '';
    const maxRetries = 2;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(RD_VAT_SERVICE_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'text/xml; charset=utf-8',
            SOAPAction: 'http://rdws.rd.go.th/Service',
            Connection: 'close'
          },
          body: soapEnvelope,
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          lastError = new Error(`RD API returned status ${response.status}`);

          if (response.status >= 400 && response.status < 500) {
            break;
          }

          if (attempt < maxRetries) {
            const delay = 1500 * attempt;
            await sleep(delay);
            continue;
          }

          break;
        } else {
          xmlText = await response.text();
          lastError = null;
          break;
        }
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        if (attempt < maxRetries) {
          const delay = 1500 * attempt;
          await sleep(delay);
        }
      }
    }

    if (lastError || !xmlText) {
      return sendProblem(res, {
        req,
        status: 503,
        type: 'https://example.com/errors/rd-service-unavailable',
        title: 'External Service Unavailable',
        detail:
          'ไม่สามารถเชื่อมต่อกับระบบกรมสรรพากรได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
        errors: {
          technicalError: lastError ? lastError.message : 'No response received'
        }
      });
    }

    if (xmlText.includes('soap:Fault')) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/rd-soap-fault',
        title: 'SOAP Fault',
        detail: 'RD VAT service returned a SOAP fault.'
      });
    }

    if (!xmlText.includes('ServiceResult')) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/rd-no-data',
        title: 'No Data Found',
        detail: 'ไม่พบข้อมูลจากระบบกรมสรรพากร'
      });
    }

    const extractValue = tag => {
      const regex = new RegExp(
        `<${tag}>.*?<anyType[^>]*>([^<]*)</anyType>`,
        's'
      );
      const match = xmlText.match(regex);
      return match ? match[1].trim() : '';
    };

    const data = {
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

    if (!data.NID) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/company-not-found',
        title: 'Company Not Found',
        detail: 'Company not found or not registered for VAT.'
      });
    }

    const branchNum = data.BranchNumber || '00000';
    const branchTitle = data.BranchTitle || '';
    const branchName = data.BranchName || '';

    let fullName = '';
    if (branchTitle) fullName += branchTitle;
    if (branchName) fullName += (fullName ? ' ' : '') + branchName;

    const addressParts = [
      data.HouseNumber ? `เลขที่ ${data.HouseNumber}` : '',
      data.MooNumber ? `หมู่ ${data.MooNumber}` : '',
      data.VillageName || '',
      data.BuildingName || '',
      data.RoomNumber ? `ห้อง ${data.RoomNumber}` : '',
      data.FloorNumber ? `ชั้น ${data.FloorNumber}` : '',
      data.SoiName ? `ซอย${data.SoiName}` : '',
      data.StreetName ? `ถนน${data.StreetName}` : ''
    ]
      .filter(Boolean)
      .join(' ');

    const province = data.ProvinceName || '';
    let district = data.AmphurName || '';

    if (province === 'กรุงเทพมหานคร' && district.startsWith('เขต')) {
      district = district.replace(/^เขต/, '');
    }

    const result = {
      companyTaxId: data.NID,
      companyName: fullName || data.BranchTitle || '',
      branchNumber: branchNum.padStart(5, '0'),
      branchName:
        branchNum === '0' || branchNum === '00000' ? 'สำนักงานใหญ่' : fullName,
      addressLine: addressParts,
      villageNo: data.MooNumber || '',
      road: data.StreetName || '',
      subDistrict: data.ThumbolName || '',
      district,
      province,
      zipCode: data.PostCode || '',
      registrationDate: data.BusinessFirstDate || ''
    };

    return res.json(result);
  } catch (error) {
    console.error('RD VAT lookup error:', error);
    return sendProblem(res, {
      req,
      status: 500,
      type: 'https://example.com/errors/internal-server-error',
      title: 'Internal Server Error',
      detail:
        error instanceof Error ? error.message : 'An unexpected error occurred while calling RD API.'
    });
  }
});

module.exports = router;

