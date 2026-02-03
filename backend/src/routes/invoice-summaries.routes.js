const express = require('express');
const { query } = require('../config/database');
const { authenticateToken, requireAdminOrStoreOwner } = require('../middleware/auth');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

// Helper function to map invoice summary to camelCase response
function mapInvoiceSummaryToResponse(record) {
  return {
    id: record.id,
    invoiceId: record.invoice_id,
    subtotal: record.subtotal,
    totalDiscount: record.total_discount,
    vatableAmount: record.vatable_amount,
    nonVatableAmount: record.non_vatable_amount,
    vatAmount: record.vat_amount,
    netAmount: record.net_amount,
    createdAt: record.created_at,
    updatedAt: record.updated_at
  };
}

/**
 * GET /api/invoice-requests/:invoiceId/summary
 * Get invoice summary for a specific invoice
 */
router.get('/:invoiceId/summary', authenticateToken, validators.uuidParam('invoiceId'), async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const result = await query(
      'SELECT * FROM invoice_summaries WHERE invoice_id = @invoiceId',
      { invoiceId }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/invoice-summary-not-found',
        title: 'Invoice summary not found',
        detail: 'The invoice summary for the specified invoice could not be found.'
      });
    }

    res.json(mapInvoiceSummaryToResponse(result.recordset[0]));
  } catch (error) {
    console.error('Get invoice summary error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch invoice summary',
      detail: 'An unexpected error occurred while fetching the invoice summary.'
    });
  }
});

/**
 * PUT /api/invoice-summaries/:summaryId
 * Update invoice summary
 * Request body uses camelCase
 */
router.put('/:summaryId', authenticateToken, requireAdminOrStoreOwner, validators.uuidParam('summaryId'), async (req, res) => {
  try {
    const { summaryId } = req.params;
    const updates = req.body;

    const setClauses = ['updated_at = GETDATE()'];
    const params = { summaryId };

    // Map camelCase request fields to snake_case DB columns
    const fieldMapping = {
      subtotal: 'subtotal',
      totalDiscount: 'total_discount',
      vatableAmount: 'vatable_amount',
      nonVatableAmount: 'non_vatable_amount',
      vatAmount: 'vat_amount',
      netAmount: 'net_amount'
    };

    Object.entries(fieldMapping).forEach(([camelKey, snakeKey]) => {
      if (updates[camelKey] !== undefined) {
        setClauses.push(`${snakeKey} = @${camelKey}`);
        params[camelKey] = updates[camelKey];
      }
    });

    if (setClauses.length === 1) {
      return sendProblem(res, {
        req,
        status: 400,
        type: 'https://example.com/errors/invalid-parameter',
        title: 'No valid fields to update',
        detail: 'At least one updatable field must be provided.'
      });
    }

    await query(`
      UPDATE invoice_summaries 
      SET ${setClauses.join(', ')} 
      WHERE id = @summaryId
    `, params);

    res.json({ message: 'Invoice summary updated successfully' });
  } catch (error) {
    console.error('Update invoice summary error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to update invoice summary',
      detail: 'An unexpected error occurred while updating the invoice summary.'
    });
  }
});

module.exports = router;
