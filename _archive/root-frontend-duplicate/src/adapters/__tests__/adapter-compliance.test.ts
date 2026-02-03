/**
 * Adapter Pattern Compliance Tests
 * ================================
 *
 * ตรวจสอบว่า APIAdapter มี methods ตรงกันตาม IDataAdapter interface
 * ระบบใช้ REST API (Express + MSSQL) เท่านั้น
 *
 * วิธีรัน:
 * 1. Import ไฟล์นี้ใน browser console หรือ
 * 2. เรียก runAdapterComplianceTests() จาก DevTools
 *
 * @see docs/PROJECT-STANDARD-AGREEMENT.md
 */

import { APIAdapter } from '../api-adapter';
import { IDataAdapter } from '../types';

const EXPECTED_DATA_ADAPTER_METHODS: (keyof IDataAdapter)[] = [
  'findBuyerBySearch',
  'findBuyerById',
  'createBuyer',
  'getBuyerIdFromData',
  'validatePosStore',
  'getPosStoreInfo',
  'getPosStores',
  'createPosStore',
  'updatePosStore',
  'deletePosStore',
  'checkShortInvoiceExists',
  'getShortInvoiceStatus',
  'createInvoiceRequest',
  'getInvoiceRequests',
  'getInvoiceRequestById',
  'updateInvoiceRequest',
  'uploadInvoiceRequestDocument',
  'uploadTouristVatRefundDocument',
  'getInvoiceItems',
  'getInvoiceItemById',
  'createInvoiceItem',
  'updateInvoiceItem',
  'deleteInvoiceItem',
  'getInvoiceSummary',
  'createInvoiceSummary',
  'updateInvoiceSummary',
  'getUserRole',
  'getUsersWithRoles',
  'addUserRole',
  'removeUserRole',
  'checkAdminExists',
];

const OPTIONAL_METHODS: string[] = [
  'setupFirstAdmin',
  'setTokenGetter',
];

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

function getMethodNames(obj: object): string[] {
  const methods: string[] = [];
  let currentObj = obj;
  do {
    Object.getOwnPropertyNames(currentObj).forEach(name => {
      if (name !== 'constructor' && typeof (obj as any)[name] === 'function') {
        if (!methods.includes(name)) methods.push(name);
      }
    });
  } while ((currentObj = Object.getPrototypeOf(currentObj)) && currentObj !== Object.prototype);
  return methods.filter(m => !m.startsWith('_'));
}

export function runAdapterComplianceTests(): AdapterComplianceReport {
  console.log('🧪 Starting Adapter Compliance Tests (APIAdapter only)...');
  const apiAdapter = new APIAdapter('http://localhost:3001');
  const apiMethods = getMethodNames(apiAdapter);

  const tests: TestResult[] = [];
  const apiMissing = EXPECTED_DATA_ADAPTER_METHODS.filter(m => !apiMethods.includes(m));

  tests.push({
    testName: 'APIAdapter: All required methods implemented',
    passed: apiMissing.length === 0,
    details: apiMissing.length === 0
      ? `✅ All ${EXPECTED_DATA_ADAPTER_METHODS.length} methods implemented`
      : `❌ Missing: ${apiMissing.join(', ')}`
  });

  const nonCamelCaseMethods = apiMethods.filter(m =>
    m.includes('_') || /^[A-Z]/.test(m)
  );
  tests.push({
    testName: 'All methods follow camelCase naming',
    passed: nonCamelCaseMethods.length === 0,
    details: nonCamelCaseMethods.length === 0
      ? '✅ All methods use camelCase'
      : `❌ Non-camelCase: ${[...new Set(nonCamelCaseMethods)].join(', ')}`
  });

  const expectedCount = EXPECTED_DATA_ADAPTER_METHODS.length;
  const apiImplemented = EXPECTED_DATA_ADAPTER_METHODS.filter(m => apiMethods.includes(m)).length;
  tests.push({
    testName: 'Method count matches expected',
    passed: apiImplemented === expectedCount,
    details: `Expected: ${expectedCount}, API: ${apiImplemented}`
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
  tests.forEach((test, index) => {
    const status = test.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${index + 1}. ${status} - ${test.testName}`);
    console.log(`   ${test.details}`);
  });
  console.log(`OVERALL: ${overallPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
  return report;
}

export function validateAdapterCompliance(): boolean {
  return runAdapterComplianceTests().overallPassed;
}

export { EXPECTED_DATA_ADAPTER_METHODS, OPTIONAL_METHODS };

if (import.meta.env.DEV) {
  console.log('💡 Adapter compliance tests available. Run: runAdapterComplianceTests()');
}
