const express = require('express');
const path = require('path');
const { query } = require('../config/database');
const { authenticateToken, requireAdminOrStoreOwner } = require('../middleware/auth');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');
const { createDocumentUpload, baseDir } = require('../utils/upload');

const router = express.Router();

// Helper function to map tourist VAT refund to camelCase response
function mapTouristVatRefundToResponse(row) {
  return {
    id: row.id,
    shortInvoiceNo: row.short_invoice_no,
    invoiceDate: row.invoice_date,
    invoiceNo: row.invoice_no,
    posTaxId: row.pos_tax_id,
    branchNo: row.branch_no,
    tourist: {
      firstName: row.tourist_first_name,
      lastName: row.tourist_last_name,
      country: row.tourist_country,
      passportNo: row.tourist_passport_no,
      passportExpiryDate: row.tourist_passport_expiry_date,
      entryDate: row.tourist_entry_date,
      exitDate: row.tourist_exit_date,
      email: row.tourist_email
    },
    totalAmount: row.total_amount,
    status: row.status,
    transactionCode: row.transaction_code,
    pp10No: row.pp10_no,
    errorCode: row.error_code,
    errorMessage: row.error_message,
    pdfUrl: row.pdf_url,
    pdfExpiryDate: row.pdf_expiry_date,
    rdStatus: row.rd_status,
    channel: row.channel,
    oaId: row.oa_id,
    liffId: row.liff_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

// Helper function to map tourist VAT refund item to camelCase response
function mapTouristVatRefundItemToResponse(row) {
  return {
    id: row.id,
    refundId: row.refund_id,
    itemSequence: row.item_sequence,
    itemCode: row.item_code,
    itemName: row.item_name,
    quantity: row.quantity,
    unitPrice: row.unit_price,
    discount: row.discount,
    vatAmount: row.vat_amount,
    luxuryFlag: row.luxury_flag,
    posNumber: row.pos_number,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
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
    email: row.store_email,
    invoiceType: row.store_invoice_type,
    invoiceMode: row.store_invoice_mode,
    supportMessage: row.store_support_message,
    logoUrl: row.store_logo_url
  };
}

/**
 * GET /api/tourist-vat-refunds
 * Get tourist VAT refund requests with optional filters
 */
router.get('/', authenticateToken, requireAdminOrStoreOwner, async (req, res) => {
  try {
    const { status, posTaxId, startDate, endDate, page = 1, limit = 20 } = req.query;

    let sql = `
      SELECT *
      FROM tourist_vat_refunds
      WHERE 1=1
    `;
    const params = {};

    if (status) {
      sql += ' AND status = @status';
      params.status = status;
    }

    if (posTaxId) {
      sql += ' AND pos_tax_id = @posTaxId';
      params.posTaxId = posTaxId;
    }

    if (startDate) {
      sql += ' AND invoice_date >= @startDate';
      params.startDate = startDate;
    }

    if (endDate) {
      sql += ' AND invoice_date <= @endDate';
      params.endDate = endDate;
    }

    sql += ' ORDER BY created_at DESC';

    // Pagination
    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ` OFFSET ${offset} ROWS FETCH NEXT ${parseInt(limit)} ROWS ONLY`;

    const result = await query(sql, params);

    // Get items and store for each refund
    const refunds = await Promise.all(
      result.recordset.map(async (row) => {
        const refund = mapTouristVatRefundToResponse(row);
        
        // Fetch items
        const itemsResult = await query(
          `SELECT * FROM tourist_vat_refund_items WHERE refund_id = @refundId ORDER BY item_sequence`,
          { refundId: row.id }
        );
        
        refund.items = itemsResult.recordset.map(mapTouristVatRefundItemToResponse);
        
        // Fetch store info
        const storeResult = await query(`
          SELECT 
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
          FROM pos_stores ps
          WHERE ps.pos_tax_id = @posTaxId AND ps.branch_number = @branchNo
        `, {
          posTaxId: row.pos_tax_id,
          branchNo: row.branch_no
        });
        
        if (storeResult.recordset.length > 0) {
          refund.store = mapStoreToResponse(storeResult.recordset[0]);
        }
        
        return refund;
      })
    );

    res.json(refunds);
  } catch (error) {
    console.error('Get tourist VAT refunds error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch tourist VAT refunds',
      detail: 'An unexpected error occurred while fetching tourist VAT refunds.'
    });
  }
});

/**
 * POST /api/tourist-vat-refunds/:id/document
 * Upload delivery document (เอกสารที่จัดส่งให้ผู้ขอ) for requester download. Auth: admin/store_owner.
 */
router.post(
  '/:id/document',
  authenticateToken,
  requireAdminOrStoreOwner,
  validators.uuidParam('id'),
  (req, res, next) => {
    const upload = createDocumentUpload('tourist');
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
        `UPDATE tourist_vat_refunds 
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
 * GET /api/tourist-vat-refunds/:id
 * Get a specific tourist VAT refund by ID (basic info)
 */
router.get('/:id', authenticateToken, requireAdminOrStoreOwner, validators.uuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT * FROM tourist_vat_refunds WHERE id = @id`,
      { id }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        title: 'Tourist VAT refund not found',
        detail: `No tourist VAT refund found with ID: ${id}`
      });
    }

    const refund = mapTouristVatRefundToResponse(result.recordset[0]);

    // Fetch items
    const itemsResult = await query(
      `SELECT * FROM tourist_vat_refund_items WHERE refund_id = @refundId ORDER BY item_sequence`,
      { refundId: id }
    );

    refund.items = itemsResult.recordset.map(mapTouristVatRefundItemToResponse);

    res.json(refund);
  } catch (error) {
    console.error('Get tourist VAT refund error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch tourist VAT refund',
      detail: 'An unexpected error occurred while fetching the tourist VAT refund.'
    });
  }
});

/**
 * GET /api/tourist-vat-refunds/:id/full
 * Get full tourist VAT refund data (tourist + store + items)
 * ใช้สำหรับโปรแกรมอื่นเรียกไปดำเนินการต่อ
 */
router.get('/:id/full', authenticateToken, requireAdminOrStoreOwner, validators.uuidParam('id'), async (req, res) => {
  try {
    const { id } = req.params;

    // 1) ดึงข้อมูล tourist VAT refund + store
    const headerResult = await query(`
      SELECT 
        tvr.*,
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
        ps.email AS store_email,
        ps.invoice_type AS store_invoice_type,
        ps.invoice_mode AS store_invoice_mode,
        ps.support_message AS store_support_message,
        ps.logo_url AS store_logo_url
      FROM tourist_vat_refunds tvr
      LEFT JOIN pos_stores ps 
        ON tvr.pos_tax_id = ps.pos_tax_id 
       AND tvr.branch_no = ps.branch_number
      WHERE tvr.id = @id
    `, { id });

    if (headerResult.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        title: 'Tourist VAT refund not found',
        detail: `No tourist VAT refund found with ID: ${id}`
      });
    }

    const headerRow = headerResult.recordset[0];
    const refund = mapTouristVatRefundToResponse(headerRow);
    const store = headerRow.store_id ? mapStoreToResponse(headerRow) : null;

    // 2) ดึงรายการสินค้า
    const itemsResult = await query(
      `SELECT * FROM tourist_vat_refund_items WHERE refund_id = @refundId ORDER BY item_sequence`,
      { refundId: id }
    );

    const items = itemsResult.recordset.map(mapTouristVatRefundItemToResponse);

    // 3) รวมเป็น payload เดียวสำหรับส่งให้โปรแกรมอื่น
    res.json({
      refund: {
        ...refund,
        items,
        store
      }
    });
  } catch (error) {
    console.error('Get full tourist VAT refund error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch full tourist VAT refund',
      detail: 'An unexpected error occurred while fetching full tourist VAT refund data.'
    });
  }
});

/**
 * POST /api/tourist-vat-refunds
 * Create new tourist VAT refund request (public)
 * Request body uses camelCase
 */
router.post('/', validators.createTouristVatRefund, async (req, res) => {
  try {
    const { shortInvoice, tourist, items, invoiceNo, totalAmount, channel = 'WEB', oaId, liffId } = req.body;

    // Validate store exists and supports tourist mode
    const storeCheck = await query(`
      SELECT is_active, invoice_mode, max_backdate_days
      FROM pos_stores 
      WHERE pos_tax_id = @posTaxId AND branch_number = @branchNo
    `, {
      posTaxId: shortInvoice.posTaxId,
      branchNo: shortInvoice.branchNo
    });

    if (storeCheck.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        title: 'Store not found',
        detail: `POS store with Tax ID ${shortInvoice.posTaxId} and branch ${shortInvoice.branchNo} not found.`
      });
    }

    const store = storeCheck.recordset[0];
    if (!store.is_active) {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Store inactive',
        detail: 'This store is currently inactive.'
      });
    }

    // Check if store supports tourist mode
    if (store.invoice_mode !== 'tourist_only' && store.invoice_mode !== 'both') {
      return sendProblem(res, {
        req,
        status: 400,
        title: 'Store does not support tourist VAT refund',
        detail: `This store (invoice_mode: ${store.invoice_mode}) does not support tourist VAT refund requests.`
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
        title: 'Invalid invoice date',
        detail: dateMessage
      });
    }

    // Check for duplicate invoice
    const duplicateCheck = await query(`
      SELECT id FROM tourist_vat_refunds 
      WHERE short_invoice_no = @shortInvoiceNo 
        AND pos_tax_id = @posTaxId 
        AND branch_no = @branchNo
    `, {
      shortInvoiceNo: shortInvoice.shortInvoiceNo,
      posTaxId: shortInvoice.posTaxId,
      branchNo: shortInvoice.branchNo
    });

    if (duplicateCheck.recordset.length > 0) {
      return sendProblem(res, {
        req,
        status: 409,
        title: 'Duplicate invoice',
        detail: `Invoice ${shortInvoice.shortInvoiceNo} (branch ${shortInvoice.branchNo}) already exists.`
      });
    }

    // Create refund record
    const refundId = await query(`
      INSERT INTO tourist_vat_refunds (
        short_invoice_no, invoice_date, invoice_no,
        pos_tax_id, branch_no,
        tourist_first_name, tourist_last_name, tourist_country,
        tourist_passport_no, tourist_passport_expiry_date,
        tourist_entry_date, tourist_exit_date, tourist_email,
        total_amount, status, channel, oa_id, liff_id
      )
      OUTPUT INSERTED.id
      VALUES (
        @shortInvoiceNo, @invoiceDate, @invoiceNo,
        @posTaxId, @branchNo,
        @firstName, @lastName, @country,
        @passportNo, @passportExpiryDate,
        @entryDate, @exitDate, @email,
        @totalAmount, 'pending', @channel, @oaId, @liffId
      )
    `, {
      shortInvoiceNo: shortInvoice.shortInvoiceNo,
      invoiceDate: shortInvoice.invoiceDate,
      invoiceNo: invoiceNo,
      posTaxId: shortInvoice.posTaxId,
      branchNo: shortInvoice.branchNo,
      firstName: tourist.firstName,
      lastName: tourist.lastName,
      country: tourist.country,
      passportNo: tourist.passportNo,
      passportExpiryDate: tourist.passportExpiryDate || null,
      entryDate: tourist.entryDate || null,
      exitDate: tourist.exitDate || null,
      email: tourist.email || null,
      totalAmount: totalAmount,
      channel: channel,
      oaId: oaId || null,
      liffId: liffId || null
    });

    const newRefundId = refundId.recordset[0].id;

    // Insert items
    if (items && items.length > 0) {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        await query(`
          INSERT INTO tourist_vat_refund_items (
            refund_id, item_sequence, item_code, item_name,
            quantity, unit_price, discount, vat_amount,
            luxury_flag, pos_number
          )
          VALUES (
            @refundId, @sequence, @itemCode, @itemName,
            @quantity, @unitPrice, @discount, @vatAmount,
            @luxuryFlag, @posNumber
          )
        `, {
          refundId: newRefundId,
          sequence: item.itemSequence || i + 1,
          itemCode: item.itemCode || null,
          itemName: item.itemName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
          vatAmount: item.vatAmount || 0,
          luxuryFlag: item.luxuryFlag || false,
          posNumber: item.posNumber || null
        });
      }
    }

    res.status(201).json({ id: newRefundId });
  } catch (error) {
    console.error('Create tourist VAT refund error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to create tourist VAT refund',
      detail: 'An unexpected error occurred while creating the tourist VAT refund.'
    });
  }
});

/**
 * PUT /api/tourist-vat-refunds/:id
 * Update tourist VAT refund (admin/store owner only)
 */
router.put('/:id', authenticateToken, requireAdminOrStoreOwner, validators.uuidParam('id'), validators.updateTouristVatRefund, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, transactionCode, pp10No, errorCode, errorMessage, pdfUrl, pdfExpiryDate, rdStatus } = req.body;

    const result = await query(`
      UPDATE tourist_vat_refunds
      SET 
        status = COALESCE(@status, status),
        transaction_code = COALESCE(@transactionCode, transaction_code),
        pp10_no = COALESCE(@pp10No, pp10_no),
        error_code = COALESCE(@errorCode, error_code),
        error_message = COALESCE(@errorMessage, error_message),
        pdf_url = COALESCE(@pdfUrl, pdf_url),
        pdf_expiry_date = COALESCE(@pdfExpiryDate, pdf_expiry_date),
        rd_status = COALESCE(@rdStatus, rd_status),
        updated_at = GETDATE()
      OUTPUT INSERTED.id
      WHERE id = @id
    `, {
      id,
      status: status || null,
      transactionCode: transactionCode || null,
      pp10No: pp10No || null,
      errorCode: errorCode || null,
      errorMessage: errorMessage || null,
      pdfUrl: pdfUrl || null,
      pdfExpiryDate: pdfExpiryDate || null,
      rdStatus: rdStatus || null
    });

    if (result.rowsAffected[0] === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        title: 'Tourist VAT refund not found',
        detail: `No tourist VAT refund found with ID: ${id}`
      });
    }

    res.json({ message: 'Tourist VAT refund updated successfully' });
  } catch (error) {
    console.error('Update tourist VAT refund error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to update tourist VAT refund',
      detail: 'An unexpected error occurred while updating the tourist VAT refund.'
    });
  }
});

module.exports = router;
