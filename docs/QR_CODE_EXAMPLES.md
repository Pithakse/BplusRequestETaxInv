# QR Code Examples

## Quick Reference

### Shortened Field Names
| Short | Full Name | Description |
|-------|-----------|-------------|
| `invNo` | `shortInvoiceNo` | Invoice number |
| `invDate` | `invoiceDate` | Date (YYYY-MM-DD) |
| `amt` | `amount` | Amount (number) |
| `taxId` | `posTaxId` | Tax ID (13 digits) |
| `brNo` | `branchNo` | Branch (5 digits) |

---

## Example 1: Head Office Invoice

### JSON
```json
{
  "invNo": "HQ-2024-001",
  "invDate": "2024-11-07",
  "amt": 2500.00,
  "taxId": "0123456789012",
  "brNo": "00000"
}
```

### Base64 Encoded
```
eyJpbnZObyI6IkhRLTIwMjQtMDAxIiwiaW52RGF0ZSI6IjIwMjQtMTEtMDciLCJhbXQiOjI1MDAuMDAsInRheElkIjoiMDEyMzQ1Njc4OTAxMiIsImJyTm8iOiIwMDAwMCJ9
```

### QR Code URL
```
https://yourdomain.com/?data=eyJpbnZObyI6IkhRLTIwMjQtMDAxIiwiaW52RGF0ZSI6IjIwMjQtMTEtMDciLCJhbXQiOjI1MDAuMDAsInRheElkIjoiMDEyMzQ1Njc4OTAxMiIsImJyTm8iOiIwMDAwMCJ9
```

---

## Example 2: Branch Office Invoice

### JSON
```json
{
  "invNo": "BR1-2024-001",
  "invDate": "2024-11-07",
  "amt": 750.50,
  "taxId": "0123456789012",
  "brNo": "00001"
}
```

### Base64 Encoded
```
eyJpbnZObyI6IkJSMS0yMDI0LTAwMSIsImludkRhdGUiOiIyMDI0LTExLTA3IiwiYW10Ijo3NTAuNTAsInRheElkIjoiMDEyMzQ1Njc4OTAxMiIsImJyTm8iOiIwMDAwMSJ9
```

### QR Code URL
```
https://yourdomain.com/?data=eyJpbnZObyI6IkJSMS0yMDI0LTAwMSIsImludkRhdGUiOiIyMDI0LTExLTA3IiwiYW10Ijo3NTAuNTAsInRheElkIjoiMDEyMzQ1Njc4OTAxMiIsImJyTm8iOiIwMDAwMSJ9
```

---

## Example 3: Decimal Amount

### JSON
```json
{
  "invNo": "DEC-2024-999",
  "invDate": "2024-11-07",
  "amt": 1234.56,
  "taxId": "9876543210987",
  "brNo": "00002"
}
```

### Base64 Encoded
```
eyJpbnZObyI6IkRFQy0yMDI0LTk5OSIsImludkRhdGUiOiIyMDI0LTExLTA3IiwiYW10IjoxMjM0LjU2LCJ0YXhJZCI6Ijk4NzY1NDMyMTA5ODciLCJick5vIjoiMDAwMDIifQ==
```

### QR Code URL
```
https://yourdomain.com/?data=eyJpbnZObyI6IkRFQy0yMDI0LTk5OSIsImludkRhdGUiOiIyMDI0LTExLTA3IiwiYW10IjoxMjM0LjU2LCJ0YXhJZCI6Ijk4NzY1NDMyMTA5ODciLCJick5vIjoiMDAwMDIifQ==
```

---

## Example 4: Yesterday's Invoice

### JSON
```json
{
  "invNo": "YES-2024-123",
  "invDate": "2024-11-06",
  "amt": 999.99,
  "taxId": "1111111111111",
  "brNo": "00000"
}
```

### Base64 Encoded
```
eyJpbnZObyI6IllFUy0yMDI0LTEyMyIsImludkRhdGUiOiIyMDI0LTExLTA2IiwiYW10Ijo5OTkuOTksInRheElkIjoiMTExMTExMTExMTExMSIsImJyTm8iOiIwMDAwMCJ9
```

### QR Code URL
```
https://yourdomain.com/?data=eyJpbnZObyI6IllFUy0yMDI0LTEyMyIsImludkRhdGUiOiIyMDI0LTExLTA2IiwiYW10Ijo5OTkuOTksInRheElkIjoiMTExMTExMTExMTExMSIsImJyTm8iOiIwMDAwMCJ9
```

---

## Testing Commands

### Generate Base64 (Node.js)
```javascript
const data = {
  invNo: "TEST-001",
  invDate: "2024-11-07",
  amt: 100.00,
  taxId: "0123456789012",
  brNo: "00000"
};
const base64 = Buffer.from(JSON.stringify(data)).toString('base64');
console.log(base64);
```

### Generate Base64 (Browser Console)
```javascript
const data = {
  invNo: "TEST-001",
  invDate: "2024-11-07",
  amt: 100.00,
  taxId: "0123456789012",
  brNo: "00000"
};
const base64 = btoa(JSON.stringify(data));
console.log(base64);
```

### Decode Base64 (Browser Console)
```javascript
const encoded = "eyJpbnZObyI6IlRFU1QtMDAxIiwiaW52RGF0ZSI6IjIwMjQtMTEtMDciLCJhbXQiOjEwMC4wMCwidGF4SWQiOiIwMTIzNDU2Nzg5MDEyIiwiYnJObyI6IjAwMDAwIn0=";
const decoded = atob(encoded);
const json = JSON.parse(decoded);
console.log(json);
```

---

## Validation Checklist

Before generating QR code, verify:

- [ ] `invNo` is not empty
- [ ] `invDate` is YYYY-MM-DD format
- [ ] `invDate` is yesterday or today
- [ ] `amt` is a positive number
- [ ] `taxId` is exactly 13 digits
- [ ] `taxId` passes check digit validation
- [ ] `brNo` is exactly 5 digits
- [ ] POS store exists in database
- [ ] Invoice number is unique for this store/branch

---

## Error Scenarios

### Missing Field
```json
{
  "invNo": "ERR-001",
  "invDate": "2024-11-07",
  "amt": 100.00,
  "taxId": "0123456789012"
  // Missing brNo
}
```
**Result:** Parse error - "ข้อมูลไม่ครบ: ไม่พบ brNo"

### Invalid Date
```json
{
  "invNo": "ERR-002",
  "invDate": "2024-12-31",  // Future date
  "amt": 100.00,
  "taxId": "0123456789012",
  "brNo": "00000"
}
```
**Result:** Validation error - "วันที่ใบกำกับภาษีต้องเป็นเมื่อวานหรือวันนี้เท่านั้น"

### Invalid Tax ID
```json
{
  "invNo": "ERR-003",
  "invDate": "2024-11-07",
  "amt": 100.00,
  "taxId": "123",  // Too short
  "brNo": "00000"
}
```
**Result:** Validation error - "เลขผู้เสียภาษีไม่ถูกต้อง"

### Duplicate Invoice
```json
{
  "invNo": "DUP-001",  // Already exists
  "invDate": "2024-11-07",
  "amt": 100.00,
  "taxId": "0123456789012",
  "brNo": "00000"
}
```
**Result:** Database error - "เลขที่ใบกำกับภาษีนี้ (สาขา 00000) เคยถูกใช้แล้ว"
