# QR Code Parameter Specification

## Overview
This document describes the JSON structure used for bypassing Step 1 (Short Invoice Input) and directly proceeding to Step 2 (Buyer Profile Input) via QR code.

## URL Format
```
https://yourdomain.com/?data={BASE64_ENCODED_JSON}
```

## JSON Structure

### Parameter Names (After Refactoring)
The JSON object uses **shortened field names** for compactness:

```json
{
  "invNo": "string",
  "invDate": "string (YYYY-MM-DD)",
  "amt": number,
  "taxId": "string (13 digits)",
  "brNo": "string (5 digits)"
}
```

### Field Descriptions

| JSON Field | TypeScript Field | Type | Required | Description | Example |
|------------|------------------|------|----------|-------------|---------|
| `invNo` | `shortInvoiceNo` | string | Yes | Short invoice number from POS | `"INV-2024-001"` |
| `invDate` | `invoiceDate` | string | Yes | Invoice date in YYYY-MM-DD format (must be yesterday or today) | `"2024-01-15"` |
| `amt` | `amount` | number | Yes | Total invoice amount | `1500.00` |
| `taxId` | `posTaxId` | string | Yes | POS store tax ID (13 digits) | `"0123456789012"` |
| `brNo` | `branchNo` | string | Yes | Branch number (5 digits, 00000 for head office) | `"00000"` |

### Validation Rules

1. **invNo** (shortInvoiceNo):
   - Cannot be empty
   - Must be unique per POS store and branch combination

2. **invDate** (invoiceDate):
   - Must be in YYYY-MM-DD format
   - Must be yesterday or today only
   - Future dates are not allowed
   - Past dates (before yesterday) are not allowed

3. **amt** (amount):
   - Must be a positive number
   - Supports decimal values (e.g., 1500.50)

4. **taxId** (posTaxId):
   - Must be exactly 13 digits
   - Must pass Thai tax ID check digit validation
   - Must exist in pos_stores table

5. **brNo** (branchNo):
   - Must be exactly 5 digits
   - Default is "00000" for head office
   - Must match the branch_number in pos_stores table

## Complete Example

### Raw JSON (Before Base64 Encoding)
```json
{
  "invNo": "POS-2024-12345",
  "invDate": "2024-01-15",
  "amt": 1500.00,
  "taxId": "0123456789012",
  "brNo": "00001"
}
```

### Base64 Encoded
```
eyJpbnZObyI6ICJQT1MtMjAyNC0xMjM0NSIsICJpbnZEYXRlIjogIjIwMjQtMDEtMTUiLCAiYW10IjogMTUwMC4wMCwgInRheElkIjogIjAxMjM0NTY3ODkwMTIiLCAiYnJObyI6ICIwMDAwMSJ9
```

### Complete QR Code URL
```
https://yourdomain.com/?data=eyJpbnZObyI6ICJQT1MtMjAyNC0xMjM0NSIsICJpbnZEYXRlIjogIjIwMjQtMDEtMTUiLCAiYW10IjogMTUwMC4wMCwgInRheElkIjogIjAxMjM0NTY3ODkwMTIiLCAiYnJObyI6ICIwMDAwMSJ9
```

## Processing Flow

1. **URL Parameter Extraction**
   - System reads the `data` parameter from URL query string

2. **Base64 Decoding**
   - Decode the Base64 string to get JSON text

3. **JSON Parsing**
   - Parse JSON text to object

4. **Field Validation**
   - Check all required fields exist
   - Validate data types and formats
   - Validate tax ID check digit
   - Check invoice date constraints

5. **Database Validation**
   - Verify POS store exists (pos_tax_id + branch_no)
   - Check for duplicate short invoice number

6. **Success**
   - Store data in `ShortInvoiceData` state
   - Skip Step 1 and navigate directly to Step 2
   - Display short invoice info in Step 2 header

## Error Handling

### Missing Fields
If any required field is missing, the system will:
- Display error message: `"ข้อมูลไม่ครบ: ไม่พบ {field_names}"`
- Stay on Step 1
- Show QR Debug Panel with parse details

### Invalid Tax ID
- Display error: `"เลขผู้เสียภาษีไม่ถูกต้อง: {taxId} (ต้องเป็น 13 หลักและผ่าน check digit)"`
- Stay on Step 1

### Duplicate Invoice
- Display error: `"เลขที่ใบกำกับภาษีนี้ (สาขา {branchNo}) เคยถูกใช้แล้ว"`
- Stay on Step 1

### Invalid Date
- Display error from validation trigger
- Stay on Step 1

## TypeScript Interface Mapping

```typescript
// QR Code JSON format (shortened names)
interface QrPayload {
  invNo: string;
  invDate: string;
  amt: number;
  taxId: string;
  brNo: string;
}

// Application internal format (full names)
interface ShortInvoiceData {
  shortInvoiceNo: string;
  invoiceDate: string;
  amount: number;
  posTaxId: string;
  branchNo: string;
}

// Mapping function in qr-utils.ts
export function parseQrCodeFromUrl(): QrParseResult {
  // ... parsing logic ...
  
  result.data = {
    shortInvoiceNo: parsedJson.invNo,
    invoiceDate: parsedJson.invDate,
    amount: Number(parsedJson.amt),
    posTaxId: parsedJson.taxId,
    branchNo: parsedJson.brNo,
  };
  
  return result;
}
```

## Testing Examples

### Head Office (Branch 00000)
```json
{
  "invNo": "HQ-2024-001",
  "invDate": "2024-11-07",
  "amt": 2500.00,
  "taxId": "1234567890123",
  "brNo": "00000"
}
```

### Branch Office (Branch 00001)
```json
{
  "invNo": "BR1-2024-001",
  "invDate": "2024-11-07",
  "amt": 750.50,
  "taxId": "1234567890123",
  "brNo": "00001"
}
```

## Notes

1. **Field Name Changes**: The JSON uses shortened field names (`invNo`, `invDate`, `amt`, `taxId`, `brNo`) instead of the original full names. This was done to reduce QR code size.

2. **Branch Number Required**: The `brNo` field is now mandatory to support multi-branch operations. Always include it, even for head office (use "00000").

3. **Date Validation**: The invoice date validation is enforced at the database level via trigger, restricting dates to yesterday or today only.

4. **Uniqueness**: The combination of `shortInvoiceNo` + `posTaxId` + `branchNo` must be unique in the system.

5. **Backwards Compatibility**: Old QR codes without `brNo` will fail validation and must be regenerated.
