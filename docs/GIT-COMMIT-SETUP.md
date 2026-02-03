# วิธีตั้งค่าเพื่อสามารถ Commit

คู่มือตั้งค่า Git เพื่อให้สามารถทำ **commit** ได้ (ชื่อและอีเมลจะแสดงในประวัติ commit)

---

## 1. ตั้งค่าชื่อและอีเมล (จำเป็น)

Git ต้องมี **user.name** และ **user.email** ก่อนถึงจะ commit ได้ ถ้ายังไม่เคยตั้ง ใช้คำสั่งด้านล่าง

### ตั้งเฉพาะโปรเจกต์นี้

รันในโฟลเดอร์โปรเจกต์ (ที่ที่มี `.git`):

```bash
git config user.name "ชื่อของคุณ"
git config user.email "your.email@example.com"
```

ตัวอย่าง:

```bash
git config user.name "สมชาย ใจดี"
git config user.email "somchai@company.com"
```

### ตั้งทั้งเครื่อง (ใช้กับทุก repo)

```bash
git config --global user.name "ชื่อของคุณ"
git config --global user.email "your.email@example.com"
```

---

## 2. ตรวจสอบว่าตั้งแล้วหรือยัง

```bash
git config user.name
git config user.email
```

ถ้าไม่มีค่า แสดงว่ายังไม่ได้ตั้ง ต้องตั้งตามข้อ 1 ก่อน

---

## 3. ขั้นตอน Commit ปกติ

```bash
# 1. ดูสถานะไฟล์ที่เปลี่ยน
git status

# 2. เลือกไฟล์ที่จะ commit (เพิ่มเข้า staging)
git add .                    # ทุกไฟล์ที่เปลี่ยน
# หรือ
git add path/to/file.ts      # เฉพาะไฟล์ที่ต้องการ

# 3. สร้าง commit พร้อมข้อความ
git commit -m "ข้อความอธิบายการเปลี่ยนแปลง"
```

ตัวอย่างข้อความ commit:

- `fix: แก้ AuthContext เมื่อ getSession ล้มเหลวให้แสดงหน้า Login`
- `docs: เพิ่มคู่มือตั้งค่า Git สำหรับ commit`
- `chore: ย้ายโฟลเดอร์ supabase ไป _archive`

---

## 4. สิ่งที่โปรเจกต์ไม่ส่งเข้า commit (.gitignore)

โปรเจกต์นี้มี `.gitignore` กันไม่ให้ commit ไฟล์เหล่านี้ (รวมถึงโฟลเดอร์):

- `node_modules/`
- `frontend/dist`, `backend/dist`
- `frontend/.env`, `backend/.env`, `.env`
- `delivery/`
- ไฟล์ `*.zip`
- ไฟล์ log, `.local`

ดังนั้น **ไม่ต้องกังวล** ว่า `.env` หรือ `node_modules` จะถูก commit โดยไม่ตั้งใจ

---

## 5. กรณี Commit ถูกปฏิเสธหรือ Error

| สถานการณ์ | วิธีแก้ |
|-----------|--------|
| **"Please tell me who you are"** | ยังไม่ได้ตั้งชื่อ/อีเมล → ตั้งตามข้อ 1 |
| **"nothing added to commit"** | ยังไม่มีไฟล์ใน staging → ใช้ `git add` ก่อน แล้วค่อย `git commit` |
| **"Permission denied" / "Authentication failed"** | ถ้าใช้ remote (GitHub/GitLab ฯลฯ) ต้องตั้งค่า authentication (SSH key หรือ Personal Access Token) ตามที่ provider แนะนำ |
| **Commit ได้แต่ push ไม่ได้** | ตรวจสอบ remote (`git remote -v`) และสิทธิ์การ push; ตั้งค่า SSH หรือ Token ตามที่ใช้อยู่ |

---

## สรุปสั้น ๆ

1. ตั้ง **user.name** และ **user.email** (ข้อ 1) — ทำครั้งเดียวพอ
2. ใช้ `git add` แล้ว `git commit -m "ข้อความ"` เมื่อต้องการ commit
3. ไฟล์ที่เป็นความลับหรือ build (เช่น `.env`, `node_modules`, `delivery/`) ถูกกันโดย `.gitignore` อยู่แล้ว

---

**เอกสารที่เกี่ยวข้อง**

- `docs/REFACTOR-CONTROL-AND-TEST-PROTOCOL.md` — แนะนำให้ commit แยกก่อน/หลัง refactor เพื่อ rollback ได้
