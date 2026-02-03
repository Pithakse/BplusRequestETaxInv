/**
 * Public routes (no auth) - for requester download by short_invoice_no + pos_tax_id + branch_no
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const { query } = require('../config/database');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

/**
 * GET /api/public/request-document
 * Query: shortInvoiceNo, posTaxId, branchNo, type=invoice|tourist
 * Streams the uploaded delivery document for requester download (no auth).
 */
router.get('/request-document', validators.requestDocument, async (req, res) => {
  try {
    const { shortInvoiceNo, posTaxId, branchNo, type } = req.query;
    const table = type === 'tourist' ? 'tourist_vat_refunds' : 'invoice_requests';
    const result = await query(
      `SELECT id, document_file_path, document_file_name FROM ${table}
       WHERE short_invoice_no = @shortInvoiceNo AND pos_tax_id = @posTaxId AND branch_no = @branchNo
         AND document_file_path IS NOT NULL AND LEN(RTRIM(document_file_path)) > 0`,
      { shortInvoiceNo, posTaxId, branchNo }
    );
    if (!result.recordset || result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        title: 'Document not found',
        detail: 'No uploaded document found for this request.'
      });
    }
    const row = result.recordset[0];
    const baseDir = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');
    const filePath = path.join(baseDir, row.document_file_path);
    if (!fs.existsSync(filePath)) {
      return sendProblem(res, {
        req,
        status: 404,
        title: 'File not found',
        detail: 'The document file is missing on server.'
      });
    }
    const fileName = row.document_file_name || path.basename(row.document_file_path) || 'document';
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    console.error('Request document download error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Download failed',
      detail: 'An unexpected error occurred while downloading the document.'
    });
  }
});

module.exports = router;
