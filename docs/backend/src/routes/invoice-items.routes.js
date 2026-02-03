const express = require('express');
const { query } = require('../config/database');
const { authenticateToken, requireAdminOrStoreOwner } = require('../middleware/auth');
const validators = require('../middleware/validation');
const { sendProblem } = require('../utils/problem');

const router = express.Router();

// Helper function to map invoice item to camelCase response
function mapInvoiceItemToResponse(record) {
  return {
    id: record.id,
    invoiceId: record.invoice_id,
    itemSequence: record.item_sequence,
    itemCode: record.item_code,
    itemName: record.item_name,
    quantity: record.quantity,
    unitPrice: record.unit_price,
    freeQuantity: record.free_quantity,
    itemDiscount: record.item_discount,
    lineTotal: record.line_total,
    hasVat: record.has_vat,
    createdAt: record.created_at,
    updatedAt: record.updated_at
  };
}

/**
 * GET /api/invoice-requests/:invoiceId/items
 * Get invoice items for a specific invoice
 */
router.get('/:invoiceId/items', authenticateToken, validators.uuidParam('invoiceId'), async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const result = await query(`
      SELECT * FROM invoice_items 
      WHERE invoice_id = @invoiceId 
      ORDER BY item_sequence
    `, { invoiceId });

    res.json(result.recordset.map(mapInvoiceItemToResponse));
  } catch (error) {
    console.error('Get invoice items error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch invoice items',
      detail: 'An unexpected error occurred while fetching invoice items.'
    });
  }
});

/**
 * GET /api/invoice-items/:itemId
 * Get invoice item by ID
 */
router.get('/:itemId', authenticateToken, validators.uuidParam('itemId'), async (req, res) => {
  try {
    const { itemId } = req.params;

    const result = await query(
      'SELECT * FROM invoice_items WHERE id = @itemId',
      { itemId }
    );

    if (result.recordset.length === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/invoice-item-not-found',
        title: 'Invoice item not found',
        detail: 'The requested invoice item could not be found.'
      });
    }

    res.json(mapInvoiceItemToResponse(result.recordset[0]));
  } catch (error) {
    console.error('Get invoice item error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to fetch invoice item',
      detail: 'An unexpected error occurred while fetching the invoice item.'
    });
  }
});

/**
 * PUT /api/invoice-items/:itemId
 * Update invoice item
 * Request body uses camelCase
 */
router.put('/:itemId', authenticateToken, requireAdminOrStoreOwner, validators.uuidParam('itemId'), async (req, res) => {
  try {
    const { itemId } = req.params;
    const updates = req.body;

    const setClauses = ['updated_at = GETDATE()'];
    const params = { itemId };

    // Map camelCase request fields to snake_case DB columns
    const fieldMapping = {
      itemCode: 'item_code',
      itemName: 'item_name',
      quantity: 'quantity',
      unitPrice: 'unit_price',
      freeQuantity: 'free_quantity',
      itemDiscount: 'item_discount',
      lineTotal: 'line_total',
      hasVat: 'has_vat'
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
      UPDATE invoice_items 
      SET ${setClauses.join(', ')} 
      WHERE id = @itemId
    `, params);

    res.json({ message: 'Invoice item updated successfully' });
  } catch (error) {
    console.error('Update invoice item error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to update invoice item',
      detail: 'An unexpected error occurred while updating the invoice item.'
    });
  }
});

/**
 * DELETE /api/invoice-items/:itemId
 * Delete invoice item
 */
router.delete('/:itemId', authenticateToken, requireAdminOrStoreOwner, validators.uuidParam('itemId'), async (req, res) => {
  try {
    const { itemId } = req.params;

    const result = await query(
      'DELETE FROM invoice_items WHERE id = @itemId',
      { itemId }
    );

    if (result.rowsAffected[0] === 0) {
      return sendProblem(res, {
        req,
        status: 404,
        type: 'https://example.com/errors/invoice-item-not-found',
        title: 'Invoice item not found',
        detail: 'The invoice item you are trying to delete does not exist.'
      });
    }

    res.json({ message: 'Invoice item deleted successfully' });
  } catch (error) {
    console.error('Delete invoice item error:', error);
    sendProblem(res, {
      req,
      status: 500,
      title: 'Failed to delete invoice item',
      detail: 'An unexpected error occurred while deleting the invoice item.'
    });
  }
});

module.exports = router;
