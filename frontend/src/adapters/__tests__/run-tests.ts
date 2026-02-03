/**
 * Adapter Test Runner
 * ===================
 * 
 * วิธีใช้งาน:
 * 1. Import ใน browser DevTools console:
 *    import('/src/adapters/__tests__/run-tests.ts').then(m => m.runAllTests())
 * 
 * 2. หรือเรียกจาก component ใดๆ:
 *    import { runAllTests } from '@/adapters/__tests__/run-tests';
 *    runAllTests();
 * 
 * @see docs/PROJECT-STANDARD-AGREEMENT.md
 * @see docs/QA-PROTOCOL.md
 */

import { runAdapterComplianceTests, validateAdapterCompliance } from './adapter-compliance.test';

export interface TestSuiteResult {
  suiteName: string;
  passed: boolean;
  duration: number;
  details: any;
}

export interface AllTestsResult {
  timestamp: string;
  totalSuites: number;
  passedSuites: number;
  failedSuites: number;
  results: TestSuiteResult[];
  overallPassed: boolean;
}

/**
 * Run all adapter tests
 */
export function runAllTests(): AllTestsResult {
  console.log('');
  console.log('🚀 LPSA v1.0 - Adapter Test Suite');
  console.log('==================================');
  console.log('');
  
  const results: TestSuiteResult[] = [];
  
  // ============================================
  // Test Suite 1: Adapter Compliance
  // ============================================
  const startTime1 = performance.now();
  const complianceReport = runAdapterComplianceTests();
  const endTime1 = performance.now();
  
  results.push({
    suiteName: 'Adapter Compliance Tests',
    passed: complianceReport.overallPassed,
    duration: endTime1 - startTime1,
    details: complianceReport
  });
  
  // ============================================
  // Summary
  // ============================================
  const passedSuites = results.filter(r => r.passed).length;
  const failedSuites = results.filter(r => !r.passed).length;
  const overallPassed = failedSuites === 0;
  
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('                    TEST SUITE SUMMARY                      ');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  
  results.forEach(result => {
    const status = result.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} - ${result.suiteName} (${result.duration.toFixed(2)}ms)`);
  });
  
  console.log('');
  console.log(`Total: ${results.length} suites, ${passedSuites} passed, ${failedSuites} failed`);
  console.log('');
  console.log(overallPassed 
    ? '🎉 ALL TEST SUITES PASSED!' 
    : '⚠️ SOME TEST SUITES FAILED - Check details above'
  );
  console.log('');
  
  return {
    timestamp: new Date().toISOString(),
    totalSuites: results.length,
    passedSuites,
    failedSuites,
    results,
    overallPassed
  };
}

/**
 * Quick validation (returns boolean)
 */
export function quickValidate(): boolean {
  return validateAdapterCompliance();
}

// Export individual test functions
export { runAdapterComplianceTests, validateAdapterCompliance };
