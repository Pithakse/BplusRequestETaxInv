const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { authenticateToken, requireAdmin, requireAdminOrStoreOwner } = require('../middleware/auth');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

// Helper function to map database record to camelCase response
function mapStoreToResponse(record) {
  return {
    id: record.id,
    posTaxId: record.pos_tax_id,
    storeName: record.store_name,
    invoiceMode: record.invoice_mode,
    branchNumber: record.branch_number,
    branchName: record.branch_name,
    addressLine: record.address_line,
    villageNo: record.village_no,
    road: record.road,
    subDistrict: record.sub_district,
    district: record.district,
    province: record.province,
    zipCode: record.zip_code,
    phone: record.phone,
    email: record.email,
    supportMessage: record.support_message,
    invoiceType: record.invoice_type,
    logoUrl: record.logo_url,
    termsAndConditions: record.terms_and_conditions,
    warrantyPolicy: record.warranty_policy,
    isActive: record.is_active,
    maxBackdateDays: record.max_backdate_days,
    createdAt: record.created_at,
    updatedAt: record.updated_at
  };
}

/**
 * GET /api/pos-stores
 * Get all POS stores (filtered by user role)
 */
router.get('/', authenticateToken, requireAdminOrStoreOwner, async (req, res) => {
  try {
    let sql = 'SELECT * FROM pos_stores';
    const params = {};

    // If store owner, filter by their assigned stores
    if (req.user.role === 'store_owner' && req.user.posTaxId) {
      sql += ' WHERE pos_tax_id = @posTaxId';
      params.posTaxId = req.user.posTaxId;
    }

    sql += ' ORDER BY store_name';

    const result = await query(sql, params);
    res.json(result.recordset.map(mapStoreToResponse));
  } catch (error) {
    console.error('Get stores error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch stores',
      detail: 'An unexpected error occurred while fetching POS stores.'
    });
  }
});

/**
 * POST /api/pos-stores
 * Create new POS store (admin only)
 * Request body uses camelCase
 */
router.post('/', authenticateToken, requireAdmin, validators.createStore, async (req, res) => {
  try {
    const storeId = uuidv4();
    const store = req.body;

    await query(`
      INSERT INTO pos_stores (
        id, pos_tax_id, store_name, branch_number, branch_name,
        address_line, village_no, road, sub_district, district, province, zip_code,
        phone, email, support_message, invoice_type, invoice_mode, logo_url, 
        terms_and_conditions, warranty_policy, max_backdate_days,
        is_active, created_at, updated_at
      ) VALUES (
        @id, @posTaxId, @storeName, @branchNumber, @branchName,
        @addressLine, @villageNo, @road, @subDistrict, @district, @province, @zipCode,
        @phone, @email, @supportMessage, @invoiceType, @invoiceMode, @logoUrl,
        @termsAndConditions, @warrantyPolicy, @maxBackdateDays,
        1, GETDATE(), GETDATE()
      )
    `, {
      id: storeId,
      posTaxId: store.posTaxId,
      storeName: store.storeName,
      branchNumber: store.branchNumber || '00000',
      branchName: store.branchName || 'สำนักงานใหญ่',
      addressLine: store.addressLine,
      villageNo: store.villageNo || null,
      road: store.road || null,
      subDistrict: store.subDistrict,
      district: store.district,
      province: store.province,
      zipCode: store.zipCode,
      phone: store.phone,
      email: store.email,
      supportMessage: store.supportMessage || 'กรณีที่ไม่ได้รับเอกสารใน 24 ชั่วโมง กรุณาติดต่อฝ่ายลูกค้าสัมพันธ์',
      invoiceType: store.invoiceType || 'full_tax_invoice',
      invoiceMode: store.invoiceMode || 'tax_only',
      logoUrl: store.logoUrl || null,
      termsAndConditions: store.termsAndConditions || null,
      warrantyPolicy: store.warrantyPolicy || null,
      maxBackdateDays: store.maxBackdateDays || 1
    });

    res.status(201).json({ storeId });
  } catch (error) {
    console.error('Create store error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to create store',
      detail: 'An unexpected error occurred while creating the POS store.'
    });
  }
});

/**
 * GET /api/pos-stores/validate/:posTaxId/:branchNo
 * Validate if POS store exists and is active
 */
router.get('/validate/:posTaxId/:branchNo', validators.validateStore, async (req, res) => {
  try {
    const { posTaxId, branchNo } = req.params;

    const result = await query(`
      SELECT store_name, is_active, max_backdate_days, invoice_mode
      FROM pos_stores 
      WHERE pos_tax_id = @posTaxId 
        AND branch_number = @branchNo 
        AND is_active = 1
    `, { posTaxId, branchNo });

    if (result.recordset.length === 0) {
      return res.json({ isValid: false });
    }

    const store = result.recordset[0];
    res.json({
      isValid: true,
      storeName: store.store_name,
      maxBackdateDays: store.max_backdate_days || 1,
      invoiceMode: store.invoice_mode
    });
  } catch (error) {
    console.error('Validate store error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to validate store',
      detail: 'An unexpected error occurred while validating the POS store.'
    });
  }
});

/**
 * GET /api/pos-stores/:posTaxId/:branchNo
 * Get POS store information
 */
router.get('/:posTaxId/:branchNo', validators.validateStore, async (req, res) => {
  try {
    const { posTaxId, branchNo } = req.params;

    const result = await query(`
      SELECT store_name, support_message, phone, email 
      FROM pos_stores 
      WHERE pos_tax_id = @posTaxId AND branch_number = @branchNo
    `, { posTaxId, branchNo });

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/store-not-found',
        title: 'Store not found',
        detail: 'The requested POS store could not be found.'
      });
    }

    const store = result.recordset[0];
    res.json({
      storeName: store.store_name,
      supportMessage: store.support_message,
      phone: store.phone,
      email: store.email
    });
  } catch (error) {
    console.error('Get store info error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch store info',
      detail: 'An unexpected error occurred while fetching POS store information.'
    });
  }
});

/**
 * PUT /api/pos-stores/:storeId
 * Update POS store
 * Request body uses camelCase, maps to snake_case DB columns
 */
router.put('/:storeId', authenticateToken, requireAdminOrStoreOwner, validators.uuidParam('storeId'), async (req, res) => {
  try {
    const { storeId } = req.params;
    const updates = req.body;

    // Build dynamic update query
    const setClauses = [];
    const params = { storeId };

    // Map camelCase request fields to snake_case DB columns
    const fieldMapping = {
      storeName: 'store_name',
      branchName: 'branch_name',
      addressLine: 'address_line',
      villageNo: 'village_no',
      road: 'road',
      subDistrict: 'sub_district',
      district: 'district',
      province: 'province',
      zipCode: 'zip_code',
      phone: 'phone',
      email: 'email',
      supportMessage: 'support_message',
      invoiceType: 'invoice_type',
      logoUrl: 'logo_url',
      termsAndConditions: 'terms_and_conditions',
      warrantyPolicy: 'warranty_policy',
      maxBackdateDays: 'max_backdate_days'
    };

    // Only admin can update isActive and invoiceMode
    if (req.user.role === 'admin') {
      fieldMapping.isActive = 'is_active';
      fieldMapping.invoiceMode = 'invoice_mode';
    }

    Object.entries(fieldMapping).forEach(([camelKey, snakeKey]) => {
      if (updates[camelKey] !== undefined) {
        setClauses.push(`${snakeKey} = @${camelKey}`);
        params[camelKey] = updates[camelKey];
      }
    });

    if (setClauses.length === 0) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-parameter',
        title: 'No valid fields to update',
        detail: 'At least one updatable field must be provided.'
      });
    }

    setClauses.push('updated_at = GETDATE()');

    await query(`
      UPDATE pos_stores 
      SET ${setClauses.join(', ')} 
      WHERE id = @storeId
    `, params);

    res.json({ message: 'Store updated successfully' });
  } catch (error) {
    console.error('Update store error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to update store',
      detail: 'An unexpected error occurred while updating the POS store.'
    });
  }
});

/**
 * DELETE /api/pos-stores/:storeId
 * Delete POS store (admin only)
 */
router.delete('/:storeId', authenticateToken, requireAdmin, validators.uuidParam('storeId'), async (req, res) => {
  try {
    const { storeId } = req.params;

    const result = await query(
      'DELETE FROM pos_stores WHERE id = @storeId',
      { storeId }
    );

    if (result.rowsAffected[0] === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/store-not-found',
        title: 'Store not found',
        detail: 'The POS store you are trying to delete does not exist.'
      });
    }

    res.json({ message: 'Store deleted successfully' });
  } catch (error) {
    console.error('Delete store error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to delete store',
      detail: 'An unexpected error occurred while deleting the POS store.'
    });
  }
});

module.exports = router;
