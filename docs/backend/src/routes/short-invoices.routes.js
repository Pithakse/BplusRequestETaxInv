const express = require('express');
const { query } = require('../config/database');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

/**
 * GET /api/short-invoices/check
 * Check if a short invoice already exists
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

module.exports = router;
