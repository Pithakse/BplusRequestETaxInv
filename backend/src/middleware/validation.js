const { body, param, query: queryValidator, validationResult } = require('express-validator');

// Handle validation errors
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// Common validators
const validators = {
  // Auth validators
  register: [
    body('email').isEmail().normalizeEmail().withMessage('Invalid email format'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    validate
  ],

  login: [
    body('email').isEmail().normalizeEmail().withMessage('Invalid email format'),
    body('password').notEmpty().withMessage('Password is required'),
    validate
  ],

  // Admin setup validators
  adminSetup: [
    body('email').isEmail().normalizeEmail().withMessage('Invalid email format'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    validate
  ],

  // User role validators
  addRole: [
    param('userId').isUUID().withMessage('Invalid user ID'),
    body('role').isIn(['admin', 'store_owner']).withMessage('Invalid role'),
    body('posTaxId').optional().matches(/^\d{13}$/).withMessage('Invalid POS tax ID format'),
    validate
  ],

  // Buyer validators
  searchBuyer: [
    queryValidator('q').notEmpty().withMessage('Search query is required'),
    queryValidator('type').isIn(['individual', 'company']).withMessage('Invalid entity type'),
    queryValidator('posTaxId').matches(/^\d{13}$/).withMessage('Invalid POS tax ID'),
    validate
  ],

  createBuyer: [
    body('entityType').isIn(['individual', 'company']).withMessage('Invalid entity type'),
    body('posTaxId').matches(/^\d{13}$/).withMessage('Invalid POS tax ID'),
    body('addressLine').notEmpty().withMessage('Address is required'),
    body('subDistrict').notEmpty().withMessage('Sub-district is required'),
    body('district').notEmpty().withMessage('District is required'),
    body('province').notEmpty().withMessage('Province is required'),
    body('zipCode').matches(/^\d{5}$/).withMessage('Invalid zip code'),
    body('phone').notEmpty().withMessage('Phone is required'),
    body('email').isEmail().withMessage('Invalid email'),
    // Conditional validation for individual
    body('fullName').custom((value, { req }) => {
      if (req.body.entityType === 'individual' && !value) {
        throw new Error('Full name is required for individual');
      }
      return true;
    }),
    body('citizenId').custom((value, { req }) => {
      if (req.body.entityType === 'individual') {
        if (!value) {
          throw new Error('Citizen ID is required for individual');
        }
        if (!/^\d{13}$/.test(value)) {
          throw new Error('Invalid citizen ID format');
        }
      }
      return true;
    }),
    // Conditional validation for company
    body('companyName').custom((value, { req }) => {
      if (req.body.entityType === 'company' && !value) {
        throw new Error('Company name is required for company');
      }
      return true;
    }),
    body('companyTaxId').custom((value, { req }) => {
      if (req.body.entityType === 'company') {
        if (!value) {
          throw new Error('Company tax ID is required for company');
        }
        if (!/^\d{13}$/.test(value)) {
          throw new Error('Invalid company tax ID format');
        }
      }
      return true;
    }),
    validate
  ],

  // POS Store validators
  validateStore: [
    param('posTaxId').matches(/^\d{13}$/).withMessage('Invalid POS tax ID'),
    param('branchNo').matches(/^\d{5}$/).withMessage('Invalid branch number'),
    validate
  ],

  createStore: [
    body('posTaxId').matches(/^\d{13}$/).withMessage('Invalid POS tax ID'),
    body('storeName').notEmpty().withMessage('Store name is required'),
    body('branchNumber').matches(/^\d{5}$/).withMessage('Invalid branch number'),
    body('branchName').notEmpty().withMessage('Branch name is required'),
    body('addressLine').notEmpty().withMessage('Address is required'),
    body('subDistrict').notEmpty().withMessage('Sub-district is required'),
    body('district').notEmpty().withMessage('District is required'),
    body('province').notEmpty().withMessage('Province is required'),
    body('zipCode').matches(/^\d{5}$/).withMessage('Invalid zip code'),
    body('phone').notEmpty().withMessage('Phone is required'),
    body('email').isEmail().withMessage('Invalid email'),
    body('invoiceMode')
      .optional()
      .isIn(['tax_only', 'tourist_only', 'both'])
      .withMessage('Invalid invoice mode'),
    validate
  ],

  // Invoice request validators
  createInvoiceRequest: [
    body('shortInvoice.posTaxId').matches(/^\d{13}$/).withMessage('Invalid POS tax ID'),
    body('shortInvoice.branchNo').matches(/^\d{5}$/).withMessage('Invalid branch number'),
    body('shortInvoice.shortInvoiceNo').notEmpty().withMessage('Invoice number is required'),
    body('shortInvoice.invoiceDate').isISO8601().withMessage('Invalid date format'),
    body('shortInvoice.amount').isNumeric().withMessage('Invalid amount'),
    validate
  ],

  // Short invoice check
  checkShortInvoice: [
    queryValidator('shortInvoiceNo').notEmpty().withMessage('Invoice number is required'),
    queryValidator('posTaxId').matches(/^\d{13}$/).withMessage('Invalid POS tax ID'),
    queryValidator('branchNo').matches(/^\d{5}$/).withMessage('Invalid branch number'),
    validate
  ],

  // Request document download (same query as check + type)
  requestDocument: [
    queryValidator('shortInvoiceNo').notEmpty().withMessage('Invoice number is required'),
    queryValidator('posTaxId').matches(/^\d{13}$/).withMessage('Invalid POS tax ID'),
    queryValidator('branchNo').matches(/^\d{5}$/).withMessage('Invalid branch number'),
    queryValidator('type').isIn(['invoice', 'tourist']).withMessage('Invalid type (invoice or tourist)'),
    validate
  ],

  // UUID param validator
  uuidParam: (paramName) => [
    param(paramName).isUUID().withMessage(`Invalid ${paramName}`),
    validate
  ],

  // Tourist VAT Refund validators
  createTouristVatRefund: [
    body('shortInvoice.posTaxId').matches(/^\d{13}$/).withMessage('Invalid POS tax ID'),
    body('shortInvoice.branchNo').matches(/^\d{5}$/).withMessage('Invalid branch number'),
    body('shortInvoice.shortInvoiceNo').notEmpty().withMessage('Invoice number is required'),
    body('shortInvoice.invoiceDate').isISO8601().withMessage('Invalid date format'),
    body('tourist.firstName').notEmpty().withMessage('Tourist first name is required'),
    body('tourist.lastName').notEmpty().withMessage('Tourist last name is required'),
    body('tourist.country').notEmpty().withMessage('Tourist country is required'),
    body('tourist.passportNo').notEmpty().withMessage('Tourist passport number is required'),
    body('tourist.passportExpiryDate').optional().isISO8601().withMessage('Invalid passport expiry date format'),
    body('tourist.entryDate').optional().isISO8601().withMessage('Invalid entry date format'),
    body('tourist.exitDate').optional().isISO8601().withMessage('Invalid exit date format'),
    body('tourist.email').optional().isEmail().withMessage('Invalid email format'),
    body('invoiceNo').notEmpty().withMessage('Invoice number is required'),
    body('totalAmount').isNumeric().withMessage('Invalid total amount'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
    body('items.*.itemName').notEmpty().withMessage('Item name is required'),
    body('items.*.quantity').isNumeric().withMessage('Invalid quantity'),
    body('items.*.unitPrice').isNumeric().withMessage('Invalid unit price'),
    body('items.*.vatAmount').optional().isNumeric().withMessage('Invalid VAT amount'),
    body('items.*.luxuryFlag').optional().isBoolean().withMessage('Invalid luxury flag'),
    validate
  ],

  updateTouristVatRefund: [
    param('id').isUUID().withMessage('Invalid refund ID'),
    body('status').optional().isIn(['pending', 'submitted', 'approved', 'rejected', 'cancelled']).withMessage('Invalid status'),
    body('transactionCode').optional().isString().withMessage('Invalid transaction code'),
    body('pp10No').optional().isString().withMessage('Invalid PP10 number'),
    body('errorCode').optional().isString().withMessage('Invalid error code'),
    body('errorMessage').optional().isString().withMessage('Invalid error message'),
    body('pdfUrl').optional().isURL().withMessage('Invalid PDF URL'),
    body('pdfExpiryDate').optional().isISO8601().withMessage('Invalid PDF expiry date format'),
    body('rdStatus').optional().isString().withMessage('Invalid RD status'),
    validate
  ]
};

module.exports = validators;
