# Quality Assurance Protocol
## LPSA v1.1 - QA Protocol

> โปรโตคอลการตรวจสอบคุณภาพ 4 ระดับ + Pre-Delivery Checklist

---

## 📋 สารบัญ

1. [Overview](#overview)
2. [Level 1: Code Verification](#level-1-code-verification)
3. [Level 2: Runtime Verification](#level-2-runtime-verification)
4. [Level 2.5: Integration Verification](#level-25-integration-verification)
5. [Level 3: Data Verification](#level-3-data-verification)
6. [Pre-Delivery Checklist](#pre-delivery-checklist)
7. [Standard Terminology](#standard-terminology)
8. [Checklists by Feature Type](#checklists-by-feature-type)
9. [Automated Tests](#automated-tests)
10. [Edge Function Verification](#edge-function-verification)

---

## Overview

### Core Principle

> **AI ตรวจสอบงานก่อนบอกว่า "เสร็จ"**
> **User focus ที่ User Experience**
> **ห้ามบอกว่า "ส่งมอบได้" โดยไม่ผ่านการตรวจสอบครบทุก Level**

### 4 Verification Levels

| Level | ตรวจอะไร | เครื่องมือ | บังคับ |
|-------|----------|-----------|--------|
| 1 | Code Verification | TypeScript, ESLint | ✅ ทุกครั้ง |
| 2 | Runtime Verification | Console, Network | ✅ ทุกครั้ง |
| 2.5 | Integration Verification | Screenshot Critical Pages | ✅ ก่อนส่งมอบ |
| 3 | Data Verification | Database, Edge Functions | ✅ เมื่อมี DB/API changes |

### Flow

```
Code Change → Level 1 → Level 2 → Level 2.5 → Level 3 → "ส่งมอบได้"
                ↓         ↓          ↓           ↓
              Code      Runtime    Visual      Data
              Clean     Clean      Verified    Correct
```

---

## Level 1: Code Verification

### ทำเมื่อไหร่

**ทุกครั้ง** ที่มีการเปลี่ยนแปลง Code

### ตรวจอะไร

| Check | วิธีตรวจ | ผ่านเมื่อ |
|-------|---------|---------|
| TypeScript Compile | Build/IDE | No errors |
| ESLint | Linter | No errors |
| Naming Standard | Manual/Test | camelCase/snake_case ถูกต้อง |
| Imports | IDE | No missing imports |

### Commands

```typescript
// IDE จะแสดง TypeScript errors อัตโนมัติ
// หรือ run build
npm run build
```

### ผ่าน Level 1

✅ บอกว่า: **"Code เขียนเสร็จ"**

---

## Level 2: Runtime Verification

### ทำเมื่อไหร่

ก่อนบอกว่า "พร้อมให้ทดสอบ"

### ตรวจอะไร

| Check | วิธีตรวจ | ผ่านเมื่อ |
|-------|---------|---------|
| Console Logs | `lov-read-console-logs` | No errors |
| Network Requests | `lov-read-network-requests` | 2xx responses |
| Session Replay | `lov-read-session-replay` | UI renders correctly |

### Commands (Lovable AI)

```
ตรวจสอบ Console Logs
```

```
ตรวจสอบ Network Requests
```

### What to Look For

**Console:**
- ❌ Error messages
- ❌ Uncaught exceptions
- ⚠️ Warnings (acceptable but should fix)

**Network:**
- ❌ 4xx errors (client errors)
- ❌ 5xx errors (server errors)
- ❌ CORS errors
- ✅ 2xx responses

### ผ่าน Level 1 + 2

✅ บอกว่า: **"พร้อมให้ทดสอบ"**

---

## Level 2.5: Integration Verification

### ทำเมื่อไหร่

**บังคับ** ก่อนบอกว่า "ส่งมอบได้"

### ตรวจอะไร

| Check | วิธีตรวจ | ผ่านเมื่อ |
|-------|---------|---------|
| Critical Pages Render | `project_debug--sandbox-screenshot` | ทุกหน้าแสดงผลถูกต้อง |
| Core Components | Visual Inspection | ไม่มี blank screens |
| Navigation Works | Screenshot Multiple Pages | ทุกหน้าเข้าถึงได้ |

### Critical Pages ที่ต้อง Screenshot

```typescript
const CRITICAL_PAGES = [
  '/',                    // Homepage
  '/login',               // User Login
  '/shop',                // Shop/Products (ถ้ามี)
  '/admin/login',         // Admin Login (ถ้ามี)
  // เพิ่มหน้าสำคัญอื่นๆ ตาม Project
];
```

### Commands (Lovable AI)

```
Screenshot หน้า / เพื่อตรวจสอบ
```

```
Screenshot หน้า /login เพื่อตรวจสอบ
```

### What to Look For

**Visual:**
- ✅ Header/Footer แสดงผลถูกต้อง
- ✅ Main content ไม่ว่างเปล่า
- ✅ Images โหลดสำเร็จ
- ✅ Forms แสดงผลครบ
- ❌ Blank/White screens
- ❌ Layout พัง
- ❌ Missing components

### Screenshot Checklist per Page

```markdown
## Screenshot Verification - [Page Name]

- [ ] Page loads without errors
- [ ] Header renders correctly
- [ ] Main content visible
- [ ] Navigation works
- [ ] No console errors shown
- [ ] No visual glitches
```

### ผ่าน Level 1 + 2 + 2.5

✅ บอกว่า: **"Visual Verified - พร้อมตรวจ Data"**

---

## Level 3: Data Verification

### ทำเมื่อไหร่

- เมื่อมีการเปลี่ยน Database Schema
- เมื่อมีการเปลี่ยน Data Mapping
- เมื่อมีการเพิ่ม/แก้ไข CRUD Operations
- เมื่อมีการเพิ่ม/แก้ไข Edge Functions

### ตรวจอะไร

| Check | วิธีตรวจ | ผ่านเมื่อ |
|-------|---------|---------|
| Database Query | `supabase--read-query` | Data correct |
| Data Mapping | Compare DB vs UI | snake_case → camelCase ถูกต้อง |
| Edge Functions | `supabase--curl_edge_functions` | 200 OK + correct response |
| Edge Cases | Test null, empty | No crashes |

### Commands (Lovable AI)

```sql
-- ตรวจข้อมูลใน Database
SELECT * FROM table_name LIMIT 10;
```

```
ทดสอบ Edge Function: /function-name
```

### What to Look For

**Database:**
- ✅ Data saved correctly
- ✅ Relationships correct
- ✅ RLS policies work

**Edge Functions:**
- ✅ Returns 200 OK
- ✅ Response format ถูกต้อง (camelCase)
- ✅ Error handling ทำงาน
- ✅ Auth/JWT verification ทำงาน

**Mapping:**
- ✅ snake_case in DB
- ✅ camelCase in TypeScript/UI
- ✅ No mixed conventions

**Edge Cases:**
- ✅ Null values handled
- ✅ Empty arrays don't crash
- ✅ Missing foreign keys handled

### ผ่าน Level 1 + 2 + 2.5 + 3

✅ บอกว่า: **"ส่งมอบได้"**

---

## Pre-Delivery Checklist

### v1.1 Complete Checklist

ต้องผ่านทุกข้อก่อนบอกว่า "ส่งมอบได้":

```markdown
## 🚀 Pre-Delivery Checklist v1.1

### Level 1: Code Verification
- [ ] TypeScript compile สำเร็จ (no errors)
- [ ] ESLint ไม่มี errors
- [ ] Imports ครบถ้วน
- [ ] Naming conventions ถูกต้อง

### Level 2: Runtime Verification
- [ ] Console logs: ไม่มี errors
- [ ] Network requests: ไม่มี 4xx/5xx errors
- [ ] No CORS errors
- [ ] No uncaught exceptions

### Level 2.5: Integration Verification
- [ ] Screenshot หน้า / : ✅ แสดงผลถูกต้อง
- [ ] Screenshot หน้า /login : ✅ แสดงผลถูกต้อง
- [ ] Screenshot หน้าสำคัญอื่นๆ : ✅ แสดงผลถูกต้อง
- [ ] ไม่มี blank screens
- [ ] Core components render ถูกต้อง

### Level 3: Data Verification (ถ้ามี DB/API changes)
- [ ] Database queries return correct data
- [ ] snake_case → camelCase mapping ถูกต้อง
- [ ] Edge Functions return 200 OK
- [ ] Edge Functions response format ถูกต้อง
- [ ] Null/empty values handled

### Final Sign-off
- [ ] ทุก Level ผ่าน
- [ ] ทดสอบ Critical Features แล้ว
- [ ] พร้อมส่งมอบ

**สถานะ: ____________**
```

---

## Standard Terminology

### ต้องใช้

| สถานะ | หมายความว่า | ผ่าน Level | เมื่อใช้ |
|-------|------------|-----------|---------|
| "Code เขียนเสร็จ" | Compile สำเร็จ | Level 1 | หลังเขียน code |
| "พร้อมให้ทดสอบ" | Runtime clean | Level 1 + 2 | หลังตรวจ console/network |
| "Visual Verified" | Screenshots ผ่าน | Level 1 + 2 + 2.5 | หลัง screenshot ครบ |
| "ส่งมอบได้" | Data ถูกต้อง | Level 1 + 2 + 2.5 + 3 | หลังผ่านทุก Level |

### ห้ามใช้

| ❌ ห้ามใช้ | ✅ ใช้แทน |
|-----------|---------|
| "น่าจะใช้ได้" | "พร้อมให้ทดสอบ" หลังผ่าน Level 2 |
| "ลองดู" | "Visual Verified" หลังผ่าน Level 2.5 |
| "ไม่น่ามีปัญหา" | ระบุ Level ที่ผ่านชัดเจน |
| "เสร็จแล้ว" | "ส่งมอบได้" หลังผ่านทุก Level |
| "น่าจะเรียบร้อย" | ระบุผลการตรวจสอบแต่ละ Level |

---

## Checklists by Feature Type

### UI Change Checklist

```markdown
## QA Checklist - UI Change

### Level 1: Code
- [ ] TypeScript compile สำเร็จ
- [ ] No ESLint errors
- [ ] Imports ถูกต้อง

### Level 2: Runtime
- [ ] Console ไม่มี errors
- [ ] UI render ถูกต้อง
- [ ] Responsive ทำงาน

### Level 2.5: Integration
- [ ] Screenshot หน้าที่แก้ไข
- [ ] ไม่มี visual glitches

### Status: ____________
```

### Database/API Change Checklist

```markdown
## QA Checklist - Database/API Change

### Level 1: Code
- [ ] TypeScript compile สำเร็จ
- [ ] Types match database schema
- [ ] Adapter methods implemented

### Level 2: Runtime
- [ ] Console ไม่มี errors
- [ ] Network requests 2xx
- [ ] No CORS errors

### Level 2.5: Integration
- [ ] Screenshot หน้าที่ใช้ data
- [ ] Data แสดงผลถูกต้อง

### Level 3: Data
- [ ] Database query returns correct data
- [ ] snake_case → camelCase mapping correct
- [ ] Edge Functions return 200 OK
- [ ] Null values handled
- [ ] Empty arrays handled

### Status: ____________
```

### Full Feature Checklist

```markdown
## QA Checklist - Full Feature

### Level 1: Code
- [ ] TypeScript compile สำเร็จ
- [ ] Naming Standard ถูกต้อง
- [ ] Both Adapters implemented

### Level 2: Runtime
- [ ] Console clean
- [ ] Network clean
- [ ] UI correct

### Level 2.5: Integration
- [ ] Screenshot ทุกหน้าสำคัญ
- [ ] ไม่มี blank screens
- [ ] Navigation works

### Level 3: Data
- [ ] CRUD operations work
- [ ] Data mapping correct
- [ ] Edge cases handled
- [ ] Edge Functions verified

### Adapter Compliance
- [ ] runAllTests() passed
- [ ] Both adapters match interface

### Status: ____________
```

---

## Automated Tests

### Adapter Compliance Tests

```typescript
import { runAllTests, quickValidate } from '@/adapters/__tests__';

// Full test with report
const results = runAllTests();
console.log('Passed:', results.summary.passed);
console.log('Failed:', results.summary.failed);

// Quick validation
const isCompliant = quickValidate();
console.log('LPSA Compliant:', isCompliant);
```

### What Tests Verify

| Test | ตรวจอะไร |
|------|---------|
| Method Count | ทั้ง 2 Adapters มี methods ครบ |
| Method Names | camelCase naming |
| Interface Match | Implements IDataAdapter |
| Consistency | ทั้ง 2 Adapters มี methods เหมือนกัน |

### Test Output

```
╔══════════════════════════════════════════════════════════════╗
║                 ADAPTER COMPLIANCE REPORT                    ║
╠══════════════════════════════════════════════════════════════╣
║ ✅ SupabaseAdapter implements all required methods           ║
║ ✅ APIAdapter implements all required methods                ║
║ ✅ Both adapters have matching method signatures             ║
║ ✅ All method names follow camelCase convention              ║
╠══════════════════════════════════════════════════════════════╣
║ OVERALL: ✅ PASSED                                           ║
╚══════════════════════════════════════════════════════════════╝
```

---

## Edge Function Verification

### ทำเมื่อไหร่

- เมื่อสร้าง/แก้ไข Edge Functions
- ก่อนส่งมอบ (ถ้า Project มี Edge Functions)

### วิธีทดสอบ

```typescript
// ใช้ Lovable AI tool
supabase--curl_edge_functions({
  path: '/function-name',
  method: 'GET'
})
```

### What to Check

| Check | Expected | ผ่านเมื่อ |
|-------|----------|---------|
| HTTP Status | 200 OK | ไม่ใช่ 4xx/5xx |
| Response Format | JSON | Valid JSON |
| Field Names | camelCase | ไม่มี snake_case |
| Error Handling | Graceful | ไม่ crash |
| Auth Required | 401 Unauthorized | Auth endpoints return 401 without token |

### Edge Function Checklist

```markdown
## Edge Function: [function-name]

### Basic Tests
- [ ] GET request returns 200 OK
- [ ] Response is valid JSON
- [ ] Fields use camelCase
- [ ] Error messages are helpful

### Auth Tests (if protected)
- [ ] Returns 401 without token
- [ ] Returns 200 with valid token
- [ ] Token validation works

### Data Tests
- [ ] Returns correct data
- [ ] Handles empty results
- [ ] Handles null values
- [ ] Pagination works (if applicable)
```

---

## Quick Reference

### Commands for AI

| คำสั่ง | ทำอะไร |
|--------|-------|
| `ตรวจสอบ Level 1` | Check TypeScript compile |
| `ตรวจสอบ Level 2` | Read console & network logs |
| `ตรวจสอบ Level 2.5` | Screenshot critical pages |
| `ตรวจสอบ Level 3` | Query database & test Edge Functions |
| `ตรวจสอบตาม LPSA v1.1` | Full 4-level check |
| `รัน Adapter Compliance Tests` | Run automated tests |
| `ทดสอบ Edge Functions` | Test all Edge Functions |

### Status Shortcuts

| Short | Full | Meaning |
|-------|------|---------|
| L1 ✅ | "Code เขียนเสร็จ" | Code compiles |
| L1+2 ✅ | "พร้อมให้ทดสอบ" | Runtime clean |
| L1+2+2.5 ✅ | "Visual Verified" | Screenshots passed |
| L1+2+2.5+3 ✅ | "ส่งมอบได้" | All verified |

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| v1.0 | 2025-01-18 | Initial release with 3 levels |
| v1.1 | 2025-01-18 | Added Level 2.5, Pre-Delivery Checklist, Edge Function Verification |

---

## Version

**LPSA v1.1** - QA Protocol

Part of Lovable Project Standard Agreement
