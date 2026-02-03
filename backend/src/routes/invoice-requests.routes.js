const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { authenticateToken, requireAdminOrStoreOwner } = require('../middleware/auth');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');
const { createDocumentUpload, baseDir } = require('../utils/upload');

const router = express.Router();

// Helper function to map invoice request to camelCase response
function mapInvoiceRequestToResponse(row) {
  return {
    id: row.id,
    shortInvoiceNo: row.short_invoice_no,
    invoiceDate: row.invoice_date,
    amount: row.amount,
    posTaxId: row.pos_tax_id,
    branchNo: row.branch_no,
    buyerId: row.buyer_id,
    status: row.status,
    channel: row.channel,
    pdfUrl: row.pdf_url,
    oaId: row.oa_id,
    liffId: row.liff_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

// Helper function to map buyer to camelCase response
function mapBuyerToResponse(record) {
  if (!record || !record.entity_type) return null;
  
  const base = {
    id: record.buyer_profile_id || record.buyer_id || record.id,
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
      branchNumber: record.buyer_branch_number || record.branch_number,
      branchName: record.buyer_branch_name || record.branch_name
    };
  }
}

// Helper function to map POS store to camelCase response
function mapStoreToResponse(row) {
  if (!row.store_id) return null;

  return {
    id: row.store_id,
    posTaxId: row.store_pos_tax_id,
    storeName: row.store_name,
    branchNumber: row.store_branch_number,
    branchName: row.store_branch_name,
    addressLine: row.store_address_line,
    villageNo: row.store_village_no,
    road: row.store_road,
    subDistrict: row.store_sub_district,
    district: row.store_district,
    province: row.store_province,
    zipCode: row.store_zip_code,
    phone: row.store_phone,
    email: row.store_email
  };
}

/**
 * GET /api/invoice-requests
 * Get invoice requests with optional filters
 */
router.get('/', authenticateToken, requireAdminOrStoreOwner, async (req, res) => {
  try {
    const { status, posTaxId, startDate, endDate, page = 1, limit = 20 } = req.query;

    let sql = `
      SELECT 
        ir.id,
        ir.short_invoice_no,
        ir.invoice_date,
        ir.amount,
        ir.pos_tax_id,
        ir.branch_no,
        ir.buyer_id,
        ir.status,
        ir.channel,
        ir.pdf_url,
        ir.oa_id,
        ir.liff_id,
        ir.created_at,
        ir.updated_at,
        bp.id AS buyer_profile_id,
        bp.entity_type,
        bp.full_name,
        bp.citizen_id,
        bp.company_type,
        bp.company_name,
        bp.company_tax_id,
        bp.branch_number AS buyer_branch_number,
        bp.branch_name AS buyer_branch_name,
        bp.address_line,
        bp.village_no,
        bp.road,
        bp.sub_district,
        bp.district,
        bp.province,
        bp.zip_code,
        bp.phone,
        bp.email,
        ps.id AS store_id,
        ps.pos_tax_id AS store_pos_tax_id,
        ps.store_name,
        ps.branch_number AS store_branch_number,
        ps.branch_name AS store_branch_name,
        ps.address_line AS store_address_line,
        ps.village_no AS store_village_no,
        ps.road AS store_road,
        ps.sub_district AS store_sub_district,
        ps.district AS store_district,
        ps.province AS store_province,
        ps.zip_code AS store_zip_code,
        ps.phone AS store_phone,
        ps.email AS store_email
      FROM invoice_requests ir
      LEFT JOIN buyer_profiles bp ON ir.buyer_id = bp.id
      LEFT JOIN pos_stores ps ON ir.pos_tax_id = ps.pos_tax_id AND ir.branch_no = ps.branch_number
      WHERE 1=1
    `;
    const params = {};

    // Filter by store for store owners
    if (req.user.role === 'store_owner' && req.user.posTaxId) {
      sql += ' AND ir.pos_tax_id = @userPosTaxId';
      params.userPosTaxId = req.user.posTaxId;
    }

    if (status) {
      sql += ' AND ir.status = @status';
      params.status = status;
    }

    if (posTaxId) {
      sql += ' AND ir.pos_tax_id = @posTaxId';
      params.posTaxId = posTaxId;
    }

    if (startDate) {
      sql += ' AND ir.invoice_date >= @startDate';
      params.startDate = startDate;
    }

    if (endDate) {
      sql += ' AND ir.invoice_date <= @endDate';
      params.endDate = endDate;
    }

    sql += ' ORDER BY ir.created_at DESC';

    // Pagination
    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ` OFFSET ${offset} ROWS FETCH NEXT ${parseInt(limit)} ROWS ONLY`;

    const result = await query(sql, params);

    // Format response with camelCase, including buyer and store info
    const requests = result.recordset.map(row => {
      const buyer = mapBuyerToResponse(row);
      const store = mapStoreToResponse(row);

      return {
        ...mapInvoiceRequestToResponse(row),
        buyer,
        // For compatibility with existing frontend (Admin export)
        posStores: store,
        // Also expose as 'store' for alignment with Edge function schema
        store
      };
    });

    res.json(requests);
  } catch (error) {
    console.error('Get invoice requests error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch invoice requests',
      detail: 'An unexpected error occurred while fetching invoice requests.'
    });
  }
});

/**
 * POST /api/invoice-requests
 * Create new invoice request (public)
 * Request body uses camelCase
 */
router.post('/', validators.createInvoiceRequest, async (req, res) => {
  try {
    const { shortInvoice, buyer, buyerId, channel = 'WEB', oaId, liffId } = req.body;

    // Validate store exists and is active
    const storeCheck = await query(`
      SELECT is_active, max_backdate_days, invoice_mode 
      FROM pos_stores 
      WHERE pos_tax_id = @posTaxId AND branch_number = @branchNo
    `, {
      posTaxId: shortInvoice.posTaxId,
      branchNo: shortInvoice.branchNo
    });

    if (storeCheck.recordset.length === 0 || !storeCheck.recordset[0].is_active) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-store',
        title: 'Invalid store',
        detail: 'POS store not found or inactive.',
        errors: {
          posTaxId: ['Store not found or inactive'],
          branchNo: ['Store not found or inactive']
        }
      });
    }

    // Check if store supports Full Tax Invoice mode
    const store = storeCheck.recordset[0];
    if (store.invoice_mode !== 'tax_only' && store.invoice_mode !== 'both') {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-invoice-mode',
        title: 'Store does not support Full Tax Invoice',
        detail: `This store (invoice_mode: ${store.invoice_mode}) does not support Full Tax Invoice requests.`,
        errors: {
          invoiceMode: [`Store invoice_mode is ${store.invoice_mode}, but Full Tax Invoice requires 'tax_only' or 'both'`]
        }
      });
    }

    // Check for duplicate invoice
    const duplicateCheck = await query(`
      SELECT id FROM invoice_requests 
      WHERE short_invoice_no = @invoiceNo 
        AND pos_tax_id = @posTaxId 
        AND branch_no = @branchNo
    `, {
      invoiceNo: shortInvoice.shortInvoiceNo,
      posTaxId: shortInvoice.posTaxId,
      branchNo: shortInvoice.branchNo
    });

    if (duplicateCheck.recordset.length > 0) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/duplicate-invoice',
        title: 'Duplicate invoice',
        detail: 'This invoice number already exists for this branch.',
        errors: {
          shortInvoiceNo: ['This invoice number already exists for this branch']
        }
      });
    }

    // Validate invoice date according to max_backdate_days
    const maxBackdateDays = store.max_backdate_days ?? 1;
    
    // Parse dates as date-only (no time component) to avoid timezone issues
    const invoiceDateStr = shortInvoice.invoiceDate; // Format: YYYY-MM-DD
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to start of day
    
    const minDate = new Date(today);
    minDate.setDate(minDate.getDate() - maxBackdateDays);
    minDate.setHours(0, 0, 0, 0); // Set to start of day
    
    const invoiceDate = new Date(invoiceDateStr + 'T00:00:00'); // Parse as local date at midnight
    invoiceDate.setHours(0, 0, 0, 0); // Ensure no time component
    
    // Validate: invoiceDate must be >= minDate AND <= today
    if (invoiceDate < minDate || invoiceDate > today) {
      const dateMessage = maxBackdateDays === 0 
        ? "วันที่ใบกำกับภาษีต้องเป็นวันนี้เท่านั้น"
        : `วันที่ใบกำกับภาษีต้องไม่เกิน ${maxBackdateDays} วันย้อนหลังจากวันนี้ (วันที่อนุญาต: ${minDate.toISOString().split('T')[0]} ถึง ${today.toISOString().split('T')[0]})`;
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-date',
        title: 'Invalid invoice date',
        detail: dateMessage,
        errors: {
          invoiceDate: [dateMessage]
        }
      });
    }

    const requestId = uuidv4();

    // If buyerId is not provided but buyer data is included, create a buyer profile
    let effectiveBuyerId = buyerId || null;

    if (!effectiveBuyerId && buyer && buyer.entityType) {
      const newBuyerId = uuidv4();

      if (buyer.entityType === 'individual') {
        await query(`
          INSERT INTO buyer_profiles (
            id, entity_type, pos_tax_id,
            full_name, citizen_id,
            address_line, village_no, road, sub_district, district, province, zip_code,
            phone, email, line_user_id,
            created_at, updated_at
          ) VALUES (
            @id, 'individual', @posTaxId,
            @fullName, @citizenId,
            @addressLine, @villageNo, @road, @subDistrict, @district, @province, @zipCode,
            @phone, @email, @lineUserId,
            GETDATE(), GETDATE()
          )
        `, {
          id: newBuyerId,
          posTaxId: shortInvoice.posTaxId,
          fullName: buyer.fullName,
          citizenId: buyer.citizenId,
          addressLine: buyer.addressLine,
          villageNo: buyer.villageNo || null,
          road: buyer.road || null,
          subDistrict: buyer.subDistrict,
          district: buyer.district,
          province: buyer.province,
          zipCode: buyer.zipCode,
          phone: buyer.phone,
          email: buyer.email,
          lineUserId: buyer.lineUserId || null
        });
      } else if (buyer.entityType === 'company') {
        await query(`
          INSERT INTO buyer_profiles (
            id, entity_type, pos_tax_id,
            company_type, company_name, company_tax_id,
            branch_number, branch_name,
            address_line, village_no, road, sub_district, district, province, zip_code,
            phone, email, line_user_id,
            created_at, updated_at
          ) VALUES (
            @id, 'company', @posTaxId,
            @companyType, @companyName, @companyTaxId,
            @branchNumber, @branchName,
            @addressLine, @villageNo, @road, @subDistrict, @district, @province, @zipCode,
            @phone, @email, @lineUserId,
            GETDATE(), GETDATE()
          )
        `, {
          id: newBuyerId,
          posTaxId: shortInvoice.posTaxId,
          companyType: buyer.companyType,
          companyName: buyer.companyName,
          companyTaxId: buyer.companyTaxId,
          branchNumber: buyer.branchNumber || '00000',
          branchName: buyer.branchName || 'สำนักงานใหญ่',
          addressLine: buyer.addressLine,
          villageNo: buyer.villageNo || null,
          road: buyer.road || null,
          subDistrict: buyer.subDistrict,
          district: buyer.district,
          province: buyer.province,
          zipCode: buyer.zipCode,
          phone: buyer.phone,
          email: buyer.email,
          lineUserId: buyer.lineUserId || null
        });
      }

      effectiveBuyerId = newBuyerId;
    }

    await query(`
      INSERT INTO invoice_requests (
        id, short_invoice_no, invoice_date, amount, pos_tax_id, branch_no,
        buyer_id, status, channel, oa_id, liff_id, created_at, updated_at
      ) VALUES (
        @id, @invoiceNo, @invoiceDate, @amount, @posTaxId, @branchNo,
        @buyerId, 'pending', @channel, @oaId, @liffId, GETDATE(), GETDATE()
      )
    `, {
      id: requestId,
      invoiceNo: shortInvoice.shortInvoiceNo,
      invoiceDate: shortInvoice.invoiceDate,
      amount: shortInvoice.amount,
      posTaxId: shortInvoice.posTaxId,
      branchNo: shortInvoice.branchNo,
      buyerId: effectiveBuyerId,
      channel,
      oaId: oaId || null,
      liffId: liffId || null
    });

    res.status(201).json({ requestId });
  } catch (error) {
    console.error('Create invoice request error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to create invoice request',
      detail: 'An unexpected error occurred while creating the invoice request.'
    });
  }
});

/**
 * POST /api/invoice-requests/:id/document
 * Upload delivery document (เอกสารที่จัดส่งให้ผู้ขอ) for requester download. Auth: admin/store_owner.
 */
router.post(
  '/:id/document',
  authenticateToken,
  requireAdminOrStoreOwner,
  validators.uuidParam('id'),
  (req, res, next) => {
    const upload = createDocumentUpload('invoice');
    upload(req, res, (err) => {
      if (err) {
        return sendProblem(res, {
          req,
          status: 400,
          title: 'Upload failed',
          detail: err.message || 'Invalid file'
        });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      const { id } = req.params;
      if (!req.file || !req.file.path) {
        return sendProblem(res, {
          req,
          status: 400,
          title: 'No file',
          detail: 'Please upload a file (field name: document).'
        });
      }
      const relativePath = path.relative(baseDir, req.file.path).replace(/\\/g, '/');
      const fileName = req.file.originalname || path.basename(req.file.path);
      await query(
        `UPDATE invoice_requests 
         SET document_file_path = @path, document_file_name = @fileName, document_uploaded_at = GETDATE(), updated_at = GETDATE()
         WHERE id = @id`,
        { id, path: relativePath, fileName }
      );
      res.json({
        message: 'Document uploaded successfully',
        documentFileName: fileName,
        documentUploadedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Upload document error:', error);
      sendProblem(res, {
        req,
        status: 500,
        title: 'Upload failed',
        detail: 'An unexpected error occurred while saving the document.'
      });
    }
  }
);

/**
 * GET /api/invoice-requests/:id
 * Get invoice request by ID (basic info)
 */
router.get('/:id', authenticateToken, validators.uuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(`
      SELECT 
        ir.id,
        ir.short_invoice_no,
        ir.invoice_date,
        ir.amount,
        ir.pos_tax_id,
        ir.branch_no,
        ir.buyer_id,
        ir.status,
        ir.channel,
        ir.pdf_url,
        ir.oa_id,
        ir.liff_id,
        ir.created_at,
        ir.updated_at,
        bp.id AS buyer_profile_id,
        bp.entity_type,
        bp.full_name,
        bp.citizen_id,
        bp.company_type,
        bp.company_name,
        bp.company_tax_id,
        bp.branch_number AS buyer_branch_number,
        bp.branch_name AS buyer_branch_name,
        bp.address_line,
        bp.village_no,
        bp.road,
        bp.sub_district,
        bp.district,
        bp.province,
        bp.zip_code,
        bp.phone,
        bp.email
      FROM invoice_requests ir
      LEFT JOIN buyer_profiles bp ON ir.buyer_id = bp.id
      WHERE ir.id = @id
    `, { id });

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/invoice-not-found',
        title: 'Invoice request not found',
        detail: 'The requested invoice could not be found.'
      });
    }

    const row = result.recordset[0];
    res.json({
      ...mapInvoiceRequestToResponse(row),
      buyer: mapBuyerToResponse(row)
    });
  } catch (error) {
    console.error('Get invoice request error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch invoice request',
      detail: 'An unexpected error occurred while fetching the invoice request.'
    });
  }
});

/**
 * GET /api/invoice-requests/:id/full
 * Get full invoice data (request + buyer + store + items + summary)
 * ใช้สำหรับโปรแกรมอื่นเรียกไปดำเนินการต่อ
 */
router.get(
  '/:id/full',
  authenticateToken,
  requireAdminOrStoreOwner,
  validators.uuidParam('id'),
  async (req, res) => {
    try {
      const { id } = req.params;

      // 1) ดึงข้อมูล invoice + buyer + store
      const headerResult = await query(`
        SELECT 
          ir.id,
          ir.short_invoice_no,
          ir.invoice_date,
          ir.amount,
          ir.pos_tax_id,
          ir.branch_no,
          ir.buyer_id,
          ir.status,
          ir.channel,
          ir.pdf_url,
          ir.oa_id,
          ir.liff_id,
          ir.created_at,
          ir.updated_at,
          bp.id AS buyer_profile_id,
          bp.entity_type,
          bp.full_name,
          bp.citizen_id,
          bp.company_type,
          bp.company_name,
          bp.company_tax_id,
          bp.branch_number AS buyer_branch_number,
          bp.branch_name AS buyer_branch_name,
          bp.address_line,
          bp.village_no,
          bp.road,
          bp.sub_district,
          bp.district,
          bp.province,
          bp.zip_code,
          bp.phone,
          bp.email,
          ps.id AS store_id,
          ps.pos_tax_id AS store_pos_tax_id,
          ps.store_name,
          ps.branch_number AS store_branch_number,
          ps.branch_name AS store_branch_name,
          ps.address_line AS store_address_line,
          ps.village_no AS store_village_no,
          ps.road AS store_road,
          ps.sub_district AS store_sub_district,
          ps.district AS store_district,
          ps.province AS store_province,
          ps.zip_code AS store_zip_code,
          ps.phone AS store_phone,
          ps.email AS store_email
        FROM invoice_requests ir
        LEFT JOIN buyer_profiles bp ON ir.buyer_id = bp.id
        LEFT JOIN pos_stores ps 
          ON ir.pos_tax_id = ps.pos_tax_id 
         AND ir.branch_no = ps.branch_number
        WHERE ir.id = @id
      `, { id });

      if (headerResult.recordset.length === 0) {
        return sendProblem(res, {
          req,
          status: 404,
          type: 'https://example.com/errors/invoice-not-found',
          title: 'Invoice request not found',
          detail: 'The requested invoice could not be found.'
        });
      }

      const headerRow = headerResult.recordset[0];
      const buyer = mapBuyerToResponse(headerRow);
      const store = mapStoreToResponse(headerRow);

      // 2) ดึงรายการสินค้า
      const itemsResult = await query(
        `
        SELECT *
        FROM invoice_items
        WHERE invoice_id = @invoiceId
        ORDER BY item_sequence
      `,
        { invoiceId: id }
      );

      const items = itemsResult.recordset.map((item) => ({
        id: item.id,
        invoiceId: item.invoice_id,
        itemSequence: item.item_sequence,
        itemCode: item.item_code,
        itemName: item.item_name,
        quantity: item.quantity,
        freeQuantity: item.free_quantity,
        unitPrice: item.unit_price,
        itemDiscount: item.item_discount,
        lineTotal: item.line_total,
        hasVat: item.has_vat,
        createdAt: item.created_at,
        updatedAt: item.updated_at
      }));

      // 3) ดึงสรุปยอด
      const summaryResult = await query(
        `
        SELECT *
        FROM invoice_summaries
        WHERE invoice_id = @invoiceId
      `,
        { invoiceId: id }
      );

      const summaryRow = summaryResult.recordset[0] || null;
      const summary = summaryRow
        ? {
            id: summaryRow.id,
            invoiceId: summaryRow.invoice_id,
            vatableAmount: summaryRow.vatable_amount,
            nonVatableAmount: summaryRow.non_vatable_amount,
            subtotal: summaryRow.subtotal,
            totalDiscount: summaryRow.total_discount,
            vatAmount: summaryRow.vat_amount,
            netAmount: summaryRow.net_amount,
            createdAt: summaryRow.created_at,
            updatedAt: summaryRow.updated_at
          }
        : null;

      // 4) รวมเป็น payload เดียวสำหรับส่งให้โปรแกรมอื่น
      res.json({
        invoice: {
          ...mapInvoiceRequestToResponse(headerRow),
          buyer,
          store,
          items,
          summary
        }
      });
    } catch (error) {
      console.error('Get full invoice error:', error);
      sendProblem(res, {
        req,
        status: 500,
        title: 'Failed to fetch full invoice',
        detail: 'An unexpected error occurred while fetching full invoice data.'
      });
    }
  }
);

/**
 * PUT /api/invoice-requests/:id
 * Update invoice request
 * Request body uses camelCase: { status, pdfUrl }
 */
router.put('/:id', authenticateToken, requireAdminOrStoreOwner, validators.uuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;
    const { status, pdfUrl } = req.body;

    const setClauses = ['updated_at = GETDATE()'];
    const params = { id };

    if (status) {
      setClauses.push('status = @status');
      params.status = status;
    }

    if (pdfUrl !== undefined) {
      setClauses.push('pdf_url = @pdfUrl');
      params.pdfUrl = pdfUrl;
    }

    await query(`
      UPDATE invoice_requests 
      SET ${setClauses.join(', ')} 
      WHERE id = @id
    `, params);

    res.json({ message: 'Invoice request updated successfully' });
  } catch (error) {
    console.error('Update invoice request error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to update invoice request',
      detail: 'An unexpected error occurred while updating the invoice request.'
    });
  }
});

module.exports = router;
