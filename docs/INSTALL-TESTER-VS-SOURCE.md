# วิธีติดตั้งบนเครื่องที่ใช้อยู่ — เปรียบเทียบชุดส่ง Tester (ไม่ส่ง source) กับชุดเดิม (ส่ง source)

คู่มือนี้อธิบาย **ความต่าง** ระหว่างชุดส่งแบบเดิม (มี source code) กับชุดส่ง Tester (ไม่ส่ง source) และ **ขั้นตอนติดตั้งบนเครื่องที่ใช้อยู่**

---

## สรุปความต่าง (ชุดเดิม vs ชุด Tester)

| รายการ | ชุดเดิม (ส่ง source) | ชุด Tester (ไม่ส่ง source) |
|--------|----------------------|----------------------------|
| **Frontend ZIP** | มี `dist/` + อาจมี `src/` | มี **เฉพาะ `dist/`** (และ root ที่มี index.html + assets) — **ไม่มี `src/`** |
| **Backend ZIP** | มีโฟลเดอร์ **`src/`** (ไฟล์ .js ทั้งหมด) + `node_modules` | **ไม่มี `src/`** — มี **`dist/app.js`** (bundle ไฟล์เดียว) + **`migrations/*.sql`** + **`scripts/run-migrate.js`** + `node_modules` |
| **Backend — npm ci** | — | **ต้องรัน `npm ci`** — ZIP ไม่รวม node_modules ตามคำสั่ง |
| **Backend — โหมดรัน** | `npm run dev` (พัฒนา) หรือ `npm start` (production) | **ไม่ใช้ `npm run dev`** — ใช้แค่ **`npm start`** (รัน `node dist/app.js`) |
| **รัน Backend** | `npm start` → รัน `node src/app.js` | `npm start` → รัน **`node dist/app.js`** |
| **รัน Migration** | `npm run migrate` → รัน `node src/migrations/run.js` | `npm run migrate` → รัน **`node scripts/run-migrate.js`** (อ่านจากโฟลเดอร์ `migrations/`) |
| **แก้ไขโค้ด** | แก้ไฟล์ใน `src/` ได้ | **แก้ไม่ได้** — ไม่มี source ให้แก้ |
| **Daily-notify job** | รัน `npm run daily-notify` ได้ (มี `src/`) | **ไม่มีในชุดส่ง** — สคริปต์นี้ใช้ได้เฉพาะเมื่อมี source |

---

## ขั้นตอนติดตั้งบนเครื่องที่ใช้อยู่ (ชุด Tester – ไม่ส่ง source)

### สิ่งที่ต้องมีบนเครื่อง

- **Node.js** 18 หรือสูงกว่า
- **MSSQL** (SQL Server หรือ SQL Express)
- **IIS** (ถ้าจะใช้เว็บผ่าน IIS) หรือเว็บเซิร์ฟเวอร์อื่น

---

### ขั้นตอนที่ 1: เตรียมฐานข้อมูล MSSQL

1. เปิด **SQL Server Management Studio** หรือ **Azure Data Studio**
2. สร้างฐานข้อมูล (ถ้ายังไม่มี):

```sql
CREATE DATABASE tax_invoice_db;
GO
```

---

### ขั้นตอนที่ 2: ติดตั้ง Backend (ชุด Tester)

1. **แตกไฟล์** `tax-invoice-backend-v1.0.0-YYYYMMDD-HHMMSS.zip` ไปยังโฟลเดอร์ที่ต้องการ  
   ตัวอย่าง: `C:\TaxInvoice\backend`

2. **ตรวจสอบโครงสร้าง** หลังแตก — ควรมีแบบนี้ (ไม่มีโฟลเดอร์ `src/`):

```
C:\TaxInvoice\backend\
├── dist\
│   └── app.js          ← แอปทั้งหมด bundle ไว้ไฟล์เดียว
├── migrations\        ← ไฟล์ SQL 001–009
├── scripts\
│   └── run-migrate.js ← ใช้รัน migration
├── node_modules\      ← ส่งมาพร้อมแล้ว — ไม่ต้อง npm install
├── package.json
├── .env.example
├── README.md
└── DEPLOYMENT.md
```

**สำคัญ (ชุด Tester):**
- **ไม่ต้องรัน `npm install`** — โฟลเดอร์ `node_modules` ส่งมาพร้อมใน ZIP แล้ว
- **ไม่ใช้ `npm run dev`** — ใช้แค่ **`npm start`** เมื่อต้องการรัน Backend

3. **สร้างไฟล์ `.env`** จาก `.env.example`:

```powershell
cd C:\TaxInvoice\backend
copy .env.example .env
notepad .env
```

แก้ค่าใน `.env` ให้ตรงกับเครื่องคุณ เช่น:

```env
PORT=3001
NODE_ENV=production

DB_HOST=localhost
DB_PORT=1433
DB_USER=sa
DB_PASSWORD=รหัสผ่านจริงของคุณ
DB_NAME=tax_invoice_db

JWT_SECRET=ใส่สตริงยาวแบบสุ่ม
JWT_EXPIRES_IN=7d
```

- ถ้าใช้ Named Instance: `DB_HOST=localhost\SQLEXPRESS`

4. **รัน Migration** (สร้างตารางใน DB):

```powershell
npm run migrate
```

- ชุด Tester จะรัน `node scripts/run-migrate.js` อ่านจากโฟลเดอร์ `migrations/`  
- ถ้าเชื่อมต่อ DB ได้ จะเห็นข้อความรันไฟล์ 001, 002, ... 009 ตามลำดับ

5. **รัน Backend**:

```powershell
npm start
```

- ชุด Tester จะรัน `node dist/app.js` (ไม่ใช่ `node src/app.js`)

6. **ทดสอบ** เปิดเบราว์เซอร์หรือรัน:

```powershell
curl http://localhost:3001/health
```

ควรได้ `{"status":"ok","timestamp":"..."}`

7. **สร้าง Admin คนแรก** (ครั้งแรกเท่านั้น):

```powershell
curl -X POST http://localhost:3001/api/admin/setup -H "Content-Type: application/json" -d "{\"email\":\"admin@yourdomain.com\",\"password\":\"รหัสผ่านที่แข็งแรง\",\"fullName\":\"Admin\"}"
```

---

### ขั้นตอนที่ 3: ติดตั้ง Frontend (ชุด Tester)

1. **แตกไฟล์** `tax-invoice-frontend-v1.0.0-YYYYMMDD-HHMMSS.zip` ไปยังโฟลเดอร์ที่ต้องการ  
   ตัวอย่าง: `C:\TaxInvoice\frontend`

2. **โครงสร้าง** หลังแตก — มีเฉพาะไฟล์ที่ build แล้ว (ไม่มี `src/`):

```
C:\TaxInvoice\frontend\
├── index.html
├── assets\
├── dist\       (ชุดเดียวกับ root)
├── package.json
├── .env.example
└── README.md
```

3. **วางบนเว็บเซิร์ฟเวอร์**
   - **IIS:** ชี้ Physical path ของ Site ไปที่โฟลเดอร์นี้ (ที่มี `index.html`)
   - **หรือ** คัดลอกเฉพาะเนื้อในโฟลเดอร์ (รวม `index.html` และ `assets/`) ไปที่ document root ของเว็บเซิร์ฟเวอร์

4. **ตั้ง SPA Routing** — ดูหัวข้อ **[Frontend SPA Routing ทำอย่างไร](#frontend-spa-routingทำอย่างไร)** ด้านล่าง

5. **URL ของ Backend**  
   Frontend ถูก build กับค่า `VITE_API_BASE_URL` ไว้แล้ว — ถ้า Backend อยู่ที่ `http://localhost:3001` หรือ domain อื่นที่ build ไว้ จะเรียก API ได้เลย  
   ถ้าเปลี่ยน URL ของ Backend ต้อง **build Frontend ใหม่** (ชุดส่ง Tester ไม่มี source ให้แก้แล้ว build ใหม่บนเครื่องคุณได้ — ต้องได้ไฟล์ build ใหม่จากผู้พัฒนา)

---

## ต่างจากชุดเดิม (ส่ง source) อย่างไร

### ชุดเดิม (ส่ง source)

- **Backend:** มีโฟลเดอร์ `src/` ครบ → รัน `node src/app.js` และ `node src/migrations/run.js`
- **Frontend:** อาจมีทั้ง `src/` และ `dist/` → ใช้แค่ `dist/` วางบนเว็บ
- **การแก้ไข:** แก้ไฟล์ใน `src/` แล้วรันใหม่ได้
- **Daily-notify:** มีไฟล์ใน `src/` จึงรัน `npm run daily-notify` ได้

### ชุด Tester (ไม่ส่ง source)

- **Backend:** **ไม่มี `src/`** — มีเฉพาะ `dist/app.js`, `migrations/`, `scripts/run-migrate.js`
- **Frontend:** **ไม่มี `src/`** — มีเฉพาะไฟล์ที่ build แล้ว
- **การแก้ไข:** **แก้โค้ดไม่ได้** — ต้องขอ build/ชุดส่งใหม่จากผู้พัฒนา
- **Daily-notify:** **ไม่มีในชุดส่ง** — ต้องการต้องใช้ชุดที่มี source

### สิ่งที่ทำเหมือนกันทั้งสองชุด

- ตั้งค่า `.env` (DB, JWT, พอร์ต ฯลฯ)
- รัน `npm run migrate` แล้ว `npm start`
- วาง Frontend ที่ document root และตั้ง SPA routing
- สร้าง Admin คนแรกผ่าน `POST /api/admin/setup`

---

## สรุปสั้น ๆ สำหรับเครื่องที่ใช้อยู่

1. เตรียม DB → สร้าง `tax_invoice_db`
2. แตก Backend ZIP → สร้าง `.env` จาก `.env.example` → `npm run migrate` → `npm start`
3. แตก Frontend ZIP → วางโฟลเดอร์ที่มี `index.html` เป็น document root ของเว็บ → ตั้ง SPA fallback
4. **ต่างจากของเดิม:** Backend ใช้ `dist/app.js` และ `scripts/run-migrate.js` แทน `src/` — ไม่มี source ให้แก้ และไม่มี daily-notify ในชุดส่ง

รายละเอียดเพิ่ม (IIS, reverse proxy, NSSM ฯลฯ): ดู `docs/INSTALLATION-GUIDE-IIS-MSSQL.md` และ `docs/DEPLOYMENT.md`

---

## Frontend SPA Routing ทำอย่างไร

แอป Frontend เป็น **Single Page Application (SPA)** — มี `index.html` ตัวเดียว แล้ว route ต่างๆ (เช่น `/`, `/auth`, `/admin`, `/tourist-vat-refund`) จัดการโดย JavaScript (React Router)  
จึงต้องตั้งค่าเว็บเซิร์ฟเวอร์ให้: **ถ้า request ไป path ที่ไม่มีไฟล์จริง (เช่น `/auth`, `/admin`) ให้ส่งกลับเป็น `index.html`** เพื่อให้แอปโหลดแล้วค่อยแสดงหน้าที่ตรงกับ path นั้น

### วิธีที่ 1: IIS (Windows)

#### ขั้นตอน

1. **ติดตั้ง URL Rewrite Module** (ถ้ายังไม่มี)
   - ดาวน์โหลด: [URL Rewrite – IIS](https://www.iis.net/downloads/microsoft/url-rewrite)
   - ติดตั้งแล้ว restart IIS ถ้าต้องการ

2. **สร้างไฟล์ `web.config`** ไว้ในโฟลเดอร์เดียวกับ `index.html` (คือ document root ของ Site)

   ตัวอย่าง: ถ้า Site ชี้ไปที่ `C:\TaxInvoice\frontend` ให้สร้างไฟล์  
   `C:\TaxInvoice\frontend\web.config` เนื้อหาดังนี้:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <!-- ถ้า request ไปที่ไฟล์หรือโฟลเดอร์ที่มีอยู่จริง ให้ส่งไฟล์นั้น (ไม่ rewrite) -->
        <rule name="Static files" stopProcessing="true">
          <match url="^(.+)$" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" />
          </conditions>
          <action type="None" />
        </rule>
        <!-- นอกนั้น (เช่น /auth, /admin) ให้ส่ง index.html เพื่อให้ SPA จัดการ route -->
        <rule name="SPA fallback" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
    <defaultDocument>
      <files>
        <clear />
        <add value="index.html" />
      </files>
    </defaultDocument>
  </system.webServer>
</configuration>
```

3. **บันทึกไฟล์** แล้วรีเฟรชหรือ recycle Application Pool ของ Site นั้น

4. **ทดสอบ**
   - เปิด `http://your-server/` → ควรเห็นหน้าแรก
   - เปิด `http://your-server/auth` → ควรเห็นหน้าล็อกอิน (ไม่ขึ้น 404)
   - เปิด `http://your-server/admin` → ควรเห็นหน้า Admin (หลังล็อกอิน) หรือ redirect ไปล็อกอิน

#### สรุปสั้น ๆ (IIS)

- ใส่ไฟล์ **`web.config`** ในโฟลเดอร์ที่มี `index.html`
- ใช้กฎ **Rewrite**: ถ้าไม่ใช่ path ไปที่ไฟล์/โฟลเดอร์ที่มีอยู่จริง → ส่ง **`/index.html`**
- ตั้ง **Default Document** เป็น `index.html`

---

### วิธีที่ 2: Nginx

ในบล็อก `server` ของ site นั้น เพิ่ม:

```nginx
location / {
    root   /path/to/your/frontend;   # ชี้ไปโฟลเดอร์ที่มี index.html
    index  index.html;
    try_files $uri $uri/ /index.html;
}
```

- `try_files $uri $uri/ /index.html` = ถ้าหาไฟล์/โฟลเดอร์ไม่เจอ ให้ส่ง `index.html` (SPA fallback)

---

### วิธีที่ 3: Apache

เปิดใช้ `mod_rewrite` แล้วในโฟลเดอร์ที่มี `index.html` สร้างไฟล์ **`.htaccess`**:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

---

### สรุป SPA Routing

| เซิร์ฟเวอร์ | วิธีทำ |
|-------------|--------|
| **IIS** | ใส่ **`web.config`** ในโฟลเดอร์ที่มี `index.html` ใช้ URL Rewrite ส่ง path ที่ไม่มีไฟล์จริงไปที่ `/index.html` |
| **Nginx** | ใช้ `try_files $uri $uri/ /index.html` ใน `location /` |
| **Apache** | ใช้ **`.htaccess`** กับ `mod_rewrite` ส่ง request ที่ไม่มีไฟล์จริงไปที่ `/index.html` |
