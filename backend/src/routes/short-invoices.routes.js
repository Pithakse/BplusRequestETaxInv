const express = require('express');
const { query } = require('../config/database');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

/**
 * GET /api/short-invoices/check
 * Check if a short invoice already exists (invoice_requests only, for backward compatibility)
 */
router.get('/check', validators.checkShortInvoice, async (req, res) => {
  try {
    const { shortInvoiceNo, posTaxId, branchNo } = req.query;

    const result = await query(`
      SELECT id FROM invoice_requests 
      WHERE short_invoice_no = @invoiceNo 
        AND pos_tax_id = @posTaxId 
        AND branch_no = @branchNo
    `, {
      invoiceNo: shortInvoiceNo,
      posTaxId,
      branchNo
    });

    res.json({ exists: result.recordset.length > 0 });
  } catch (error) {
    console.error('Check short invoice error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to check invoice',
      detail: 'An unexpected error occurred while checking the invoice.'
    });
  }
});

/**
 * GET /api/short-invoices/status
 * For requester scanning QR again: returns exists, requestType, status, hasDocument, downloadUrl.
 * Check invoice_requests first, then tourist_vat_refunds.
 */
router.get('/status', validators.checkShortInvoice, async (req, res) => {
  try {
    const { shortInvoiceNo, posTaxId, branchNo } = req.query;
    const baseUrl = (req.protocol || 'http') + '://' + (req.get('host') || req.hostname);

    const invResult = await query(`
      SELECT id, status, document_file_path, document_file_name
      FROM invoice_requests
      WHERE short_invoice_no = @invoiceNo AND pos_tax_id = @posTaxId AND branch_no = @branchNo
    `, { invoiceNo: shortInvoiceNo, posTaxId, branchNo });

    if (invResult.recordset && invResult.recordset.length > 0) {
      const row = invResult.recordset[0];
      const hasDocument = !!(row.document_file_path && String(row.document_file_path).trim());
      const downloadUrl = hasDocument
        ? `${baseUrl}/api/public/request-document?shortInvoiceNo=${encodeURIComponent(shortInvoiceNo)}&posTaxId=${encodeURIComponent(posTaxId)}&branchNo=${encodeURIComponent(branchNo)}&type=invoice`
        : null;
      return res.json({
        exists: true,
        requestType: 'invoice',
        status: row.status,
        hasDocument,
        downloadUrl
      });
    }

    const tourResult = await query(`
      SELECT id, status, document_file_path, document_file_name
      FROM tourist_vat_refunds
      WHERE short_invoice_no = @invoiceNo AND pos_tax_id = @posTaxId AND branch_no = @branchNo
    `, { invoiceNo: shortInvoiceNo, posTaxId, branchNo });

    if (tourResult.recordset && tourResult.recordset.length > 0) {
      const row = tourResult.recordset[0];
      const hasDocument = !!(row.document_file_path && String(row.document_file_path).trim());
      const downloadUrl = hasDocument
        ? `${baseUrl}/api/public/request-document?shortInvoiceNo=${encodeURIComponent(shortInvoiceNo)}&posTaxId=${encodeURIComponent(posTaxId)}&branchNo=${encodeURIComponent(branchNo)}&type=tourist`
        : null;
      return res.json({
        exists: true,
        requestType: 'tourist_vat',
        status: row.status,
        hasDocument,
        downloadUrl
      });
    }

    res.json({ exists: false, requestType: null, status: null, hasDocument: false, downloadUrl: null });
  } catch (error) {
    console.error('Short invoice status error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to get request status',
      detail: 'An unexpected error occurred.'
    });
  }
});

module.exports = router;
