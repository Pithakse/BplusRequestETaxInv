/**
 * Adapter Pattern Compliance Tests
 * ================================
 *
 * ตรวจสอบว่า APIAdapter มี methods ตรงตาม IDataAdapter interface
 * Frontend ใช้ REST API (Express + MSSQL) เท่านั้น
 *
 * วิธีรัน:
 * 1. Import ไฟล์นี้ใน browser console หรือ
 * 2. เรียก runAdapterComplianceTests() จาก DevTools
 *
 * @see docs/PROJECT-STANDARD-AGREEMENT.md
 */

import { APIAdapter } from '../api-adapter';
import { IDataAdapter } from '../types';

// ============================================
// Expected Methods from IDataAdapter Interface
// ============================================
const EXPECTED_DATA_ADAPTER_METHODS: (keyof IDataAdapter)[] = [
  // Buyer operations
  'findBuyerBySearch',
  'findBuyerById',
  'createBuyer',
  'getBuyerIdFromData',

  // POS Store operations
  'validatePosStore',
  'getPosStoreInfo',
  'getPosStores',
  'createPosStore',
  'updatePosStore',
  'deletePosStore',

  // Invoice operations
  'checkShortInvoiceExists',
  'createInvoiceRequest',
  'getInvoiceRequests',
  'getInvoiceRequestById',
  'updateInvoiceRequest',

  // Invoice Items operations
  'getInvoiceItems',
  'getInvoiceItemById',
  'createInvoiceItem',
  'updateInvoiceItem',
  'deleteInvoiceItem',

  // Invoice Summary operations
  'getInvoiceSummary',
  'createInvoiceSummary',
  'updateInvoiceSummary',

  // User/Role operations
  'getUserRole',
  'getUsersWithRoles',
  'addUserRole',
  'removeUserRole',

  // Admin setup
  'checkAdminExists',
];

// Optional methods (APIAdapter specific or extra)
const OPTIONAL_METHODS: string[] = [
  'setupFirstAdmin',
  'setTokenGetter',
  'getShortInvoiceStatus',
  'uploadInvoiceRequestDocument',
  'uploadTouristVatRefundDocument',
];

// ============================================
// Test Result Types
// ============================================
interface TestResult {
  testName: string;
  passed: boolean;
  details: string;
}

interface AdapterComplianceReport {
  timestamp: string;
  apiAdapter: {
    totalMethods: number;
    implementedMethods: string[];
    missingMethods: string[];
    extraMethods: string[];
  };
  tests: TestResult[];
  overallPassed: boolean;
}

// ============================================
// Helper Functions
// ============================================

function getMethodNames(obj: object): string[] {
  const methods: string[] = [];
  let currentObj = obj;

  do {
    Object.getOwnPropertyNames(currentObj).forEach(name => {
      if (name !== 'constructor' && typeof (obj as any)[name] === 'function') {
        if (!methods.includes(name)) {
          methods.push(name);
        }
      }
    });
  } while ((currentObj = Object.getPrototypeOf(currentObj)) && currentObj !== Object.prototype);

  return methods.filter(m => !m.startsWith('_'));
}

// ============================================
// Main Test Function
// ============================================

export function runAdapterComplianceTests(): AdapterComplianceReport {
  console.log('🧪 Starting Adapter Compliance Tests...');
  console.log('📋 APIAdapter only (Express + MSSQL)');
  console.log('');

  const apiAdapter = new APIAdapter('http://localhost:3001');
  const apiMethods = getMethodNames(apiAdapter);

  const tests: TestResult[] = [];

  // Test 1: All required methods exist in APIAdapter
  const apiMissing = EXPECTED_DATA_ADAPTER_METHODS.filter(
    m => !apiMethods.includes(m)
  );
  tests.push({
    testName: 'APIAdapter: All required methods implemented',
    passed: apiMissing.length === 0,
    details: apiMissing.length === 0
      ? `✅ All ${EXPECTED_DATA_ADAPTER_METHODS.length} methods implemented`
      : `❌ Missing: ${apiMissing.join(', ')}`
  });

  // Test 2: Naming Standard compliance (camelCase)
  const nonCamelCaseMethods = apiMethods.filter(m => {
    return m.includes('_') || /^[A-Z]/.test(m);
  });
  tests.push({
    testName: 'All methods follow camelCase naming',
    passed: nonCamelCaseMethods.length === 0,
    details: nonCamelCaseMethods.length === 0
      ? '✅ All methods use camelCase'
      : `❌ Non-camelCase methods: ${[...new Set(nonCamelCaseMethods)].join(', ')}`
  });

  // Test 3: Method count
  const apiImplemented = EXPECTED_DATA_ADAPTER_METHODS.filter(m => apiMethods.includes(m)).length;
  const expectedCount = EXPECTED_DATA_ADAPTER_METHODS.length;
  tests.push({
    testName: 'Method count matches expected',
    passed: apiImplemented === expectedCount,
    details: `Expected: ${expectedCount}, APIAdapter: ${apiImplemented}`
  });

  const overallPassed = tests.every(t => t.passed);

  const report: AdapterComplianceReport = {
    timestamp: new Date().toISOString(),
    apiAdapter: {
      totalMethods: apiMethods.length,
      implementedMethods: EXPECTED_DATA_ADAPTER_METHODS.filter(m => apiMethods.includes(m)),
      missingMethods: apiMissing,
      extraMethods: apiMethods.filter(m =>
        !EXPECTED_DATA_ADAPTER_METHODS.includes(m as keyof IDataAdapter) &&
        !OPTIONAL_METHODS.includes(m)
      )
    },
    tests,
    overallPassed
  };

  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('           ADAPTER COMPLIANCE TEST RESULTS                  ');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');

  tests.forEach((test, index) => {
    const status = test.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${index + 1}. ${status} - ${test.testName}`);
    console.log(`   ${test.details}`);
    console.log('');
  });

  console.log('═══════════════════════════════════════════════════════════');
  console.log(`OVERALL: ${overallPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');

  console.log('📊 Method Implementation Summary:');
  console.log('');
  console.log('| Method | APIAdapter |');
  console.log('|--------|------------|');
  EXPECTED_DATA_ADAPTER_METHODS.forEach(method => {
    const inApi = apiMethods.includes(method) ? '✅' : '❌';
    console.log(`| ${method} | ${inApi} |`);
  });

  return report;
}

export function validateAdapterCompliance(): boolean {
  const report = runAdapterComplianceTests();
  return report.overallPassed;
}

export { EXPECTED_DATA_ADAPTER_METHODS, OPTIONAL_METHODS };

if (import.meta.env.DEV) {
  console.log('💡 Adapter compliance tests available.');
  console.log('   Run: runAdapterComplianceTests()');
}
