const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

/**
 * GET /api/buyers/search
 * Search for buyers by query
 */
router.get('/search', validators.searchBuyer, async (req, res) => {
  try {
    const { q, type, posTaxId } = req.query;

    // Validate query format for security
    if (!/^\d{9,13}$/.test(q)) {
      return res.json([]);
    }

    const field = type === 'individual' ? 'citizen_id' : 'company_tax_id';

    const result = await query(`
      SELECT * FROM buyer_profiles 
      WHERE entity_type = @entityType 
        AND pos_tax_id = @posTaxId 
        AND (${field} = @searchQuery OR phone = @searchQuery)
    `, {
      entityType: type,
      posTaxId,
      searchQuery: q
    });

    res.json(result.recordset.map(mapBuyerToResponse));
  } catch (error) {
    console.error('Search buyer error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to search buyers',
      detail: 'An unexpected error occurred while searching for buyers.'
    });
  }
});

/**
 * GET /api/buyers/:id
 * Get buyer by ID
 */
router.get('/:id', validators.uuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'SELECT * FROM buyer_profiles WHERE id = @id',
      { id }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/buyer-not-found',
        title: 'Buyer not found',
        detail: 'The requested buyer could not be found.'
      });
    }

    res.json(mapBuyerToResponse(result.recordset[0]));
  } catch (error) {
    console.error('Get buyer error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch buyer',
      detail: 'An unexpected error occurred while fetching the buyer.'
    });
  }
});

/**
 * POST /api/buyers
 * Create new buyer
 */
router.post('/', validators.createBuyer, async (req, res) => {
  try {
    const buyerId = uuidv4();
    const buyer = req.body;

    const columns = [
      'id', 'entity_type', 'pos_tax_id', 'address_line', 'village_no', 'road',
      'sub_district', 'district', 'province', 'zip_code', 'phone', 'email',
      'created_at', 'updated_at'
    ];

    const values = [
      '@id', '@entityType', '@posTaxId', '@addressLine', '@villageNo', '@road',
      '@subDistrict', '@district', '@province', '@zipCode', '@phone', '@email',
      'GETDATE()', 'GETDATE()'
    ];

    const params = {
      id: buyerId,
      entityType: buyer.entityType,
      posTaxId: buyer.posTaxId,
      addressLine: buyer.addressLine,
      villageNo: buyer.villageNo || null,
      road: buyer.road || null,
      subDistrict: buyer.subDistrict,
      district: buyer.district,
      province: buyer.province,
      zipCode: buyer.zipCode,
      phone: buyer.phone,
      email: buyer.email
    };

    if (buyer.entityType === 'individual') {
      columns.push('full_name', 'citizen_id');
      values.push('@fullName', '@citizenId');
      params.fullName = buyer.fullName;
      params.citizenId = buyer.citizenId;
    } else {
      columns.push('company_type', 'company_name', 'company_tax_id', 'branch_number', 'branch_name');
      values.push('@companyType', '@companyName', '@companyTaxId', '@branchNumber', '@branchName');
      params.companyType = buyer.companyType || null;
      params.companyName = buyer.companyName;
      params.companyTaxId = buyer.companyTaxId;
      params.branchNumber = buyer.branchNumber || '00000';
      params.branchName = buyer.branchName || 'สำนักงานใหญ่';
    }

    await query(`
      INSERT INTO buyer_profiles (${columns.join(', ')})
      VALUES (${values.join(', ')})
    `, params);

    res.status(201).json({ buyerId });
  } catch (error) {
    console.error('Create buyer error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to create buyer',
      detail: 'An unexpected error occurred while creating the buyer.'
    });
  }
});

// Helper function to map database record to response format
function mapBuyerToResponse(record) {
  const base = {
    id: record.id,
    entityType: record.entity_type,
    addressLine: record.address_line,
    villageNo: record.village_no,
    road: record.road,
    subDistrict: record.sub_district,
    district: record.district,
    province: record.province,
    zipCode: record.zip_code,
    phone: record.phone,
    email: record.email
  };

  if (record.entity_type === 'individual') {
    return {
      ...base,
      fullName: record.full_name,
      citizenId: record.citizen_id
    };
  } else {
    return {
      ...base,
      companyType: record.company_type,
      companyName: record.company_name,
      companyTaxId: record.company_tax_id,
      branchNumber: record.branch_number,
      branchName: record.branch_name
    };
  }
}

module.exports = router;
