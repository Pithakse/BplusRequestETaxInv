# Binary Delivery Documentation Index

## 📚 เอกสารทั้งหมดเกี่ยวกับ Binary Delivery

**ชุดส่ง Tester: ไม่ส่ง source code** — Frontend เฉพาะ dist; Backend เฉพาะ dist + migrations + scripts

### สำหรับผู้เตรียมส่งมอบ

1. **[BINARY-PREPARATION-GUIDE-TH.md](./BINARY-PREPARATION-GUIDE-TH.md)** ⭐ **แนะนำ**
   - คู่มือละเอียดภาษาไทย
   - ขั้นตอนการเตรียม Frontend และ Backend Binary
   - Checklist และ Troubleshooting

2. **[BINARY-PREPARATION-QUICK-START.md](./BINARY-PREPARATION-QUICK-START.md)**
   - คู่มือด่วน 2-3 ขั้นตอน
   - สำหรับผู้ที่ต้องการทำเร็วๆ

3. **[BINARY-DELIVERY-GUIDE.md](./BINARY-DELIVERY-GUIDE.md)**
   - คู่มือภาษาอังกฤษ (Technical)
   - รายละเอียดโครงสร้างและ build scripts

### สำหรับผู้รับมอบ

1. **INSTALLATION-GUIDE.md** (ใน delivery package)
   - คู่มือการติดตั้งแบบละเอียด
   - ครอบคลุมทั้ง Frontend และ Backend

2. **QUICK-START.md** (ใน delivery package)
   - คู่มือด่วนสำหรับเริ่มต้นใช้งาน

3. **frontend-binary/DEPLOYMENT.md** (ใน Frontend package)
   - คู่มือ deploy Frontend เฉพาะ
   - Nginx, IIS, Apache configurations

4. **backend-binary/DEPLOYMENT.md** (ใน Backend package)
   - คู่มือ deploy Backend เฉพาะ
   - Database setup, PM2, Windows Service

## 🚀 Quick Reference

### Build Binary Packages

```powershell
# สร้าง delivery package ที่สมบูรณ์ (แนะนำ)
cd scripts
.\create-delivery-package.ps1 -Version "1.0.0"

# หรือ build แยก
.\build-all-binaries.ps1
```

### Output Locations

- **Binary packages:** `delivery/frontend-binary/`, `delivery/backend-binary/`
- **Delivery package:** `delivery-package-YYYYMMDD/`
- **ZIP files:** ใน delivery package directory

## 📋 Checklist

### ก่อน Build
- [ ] Code tested and working
- [ ] No hardcoded credentials
- [ ] Documentation updated
- [ ] Version numbers updated

### หลัง Build
- [ ] Frontend binary created
- [ ] Backend binary created
- [ ] Both tested successfully
- [ ] Security checklist passed

### ก่อนส่งมอบ
- [ ] ZIP files created
- [ ] Documentation included
- [ ] Version information correct
- [ ] Delivery package complete

## 🔗 Related Documentation

- [PROJECT-STRUCTURE.md](./PROJECT-STRUCTURE.md) - โครงสร้างโปรเจกต์
- [FRONTEND-BACKEND-SEPARATION.md](./FRONTEND-BACKEND-SEPARATION.md) - การแยก Frontend/Backend
- [CODE-ORGANIZATION-SUMMARY.md](./CODE-ORGANIZATION-SUMMARY.md) - สรุปการจัดระเบียบโค้ด

---

**Last Updated:** 2026-01-31
