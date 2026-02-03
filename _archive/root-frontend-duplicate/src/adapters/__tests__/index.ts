/**
 * Adapter Tests Index
 * ===================
 * 
 * Export all test utilities for easy access
 * 
 * Usage:
 * import { runAllTests, quickValidate } from '@/adapters/__tests__';
 */

export { 
  runAllTests, 
  quickValidate,
  runAdapterComplianceTests,
  validateAdapterCompliance 
} from './run-tests';

export { 
  EXPECTED_DATA_ADAPTER_METHODS,
  OPTIONAL_METHODS 
} from './adapter-compliance.test';

export type { 
  TestSuiteResult, 
  AllTestsResult 
} from './run-tests';
