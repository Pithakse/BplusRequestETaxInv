import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Copy, Check, ChevronDown, ChevronRight, Key, Database, Globe, FileText, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

// REST API (Express + MSSQL)
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
}

const CodeBlock = ({ code, language = 'bash', title }: CodeBlockProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group">
      {title && (
        <div className="text-xs text-muted-foreground mb-1 font-medium">{title}</div>
      )}
      <div className="bg-muted rounded-lg p-4 font-mono text-sm overflow-x-auto">
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={handleCopy}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </Button>
        <pre className="whitespace-pre-wrap break-all">{code}</pre>
      </div>
    </div>
  );
};

interface EndpointCardProps {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  description: string;
  requiresAuth: boolean;
  parameters?: { name: string; type: string; description: string; required?: boolean }[];
  curlExample: string;
  responseExample: string;
}

const EndpointCard = ({ method, path, description, requiresAuth, parameters, curlExample, responseExample }: EndpointCardProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const methodColors = {
    GET: 'bg-green-500/10 text-green-600 border-green-500/20',
    POST: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    PUT: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
    DELETE: 'bg-red-500/10 text-red-600 border-red-500/20',
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="border rounded-lg">
      <CollapsibleTrigger className="flex items-center justify-between w-full p-4 hover:bg-muted/50">
        <div className="flex items-center gap-3">
          <Badge className={methodColors[method]}>{method}</Badge>
          <code className="text-sm font-mono">{path}</code>
          {requiresAuth && (
            <Badge variant="outline" className="text-xs">
              <Key className="h-3 w-3 mr-1" />
              Auth
            </Badge>
          )}
        </div>
        {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="px-4 pb-4 space-y-4">
          <p className="text-sm text-muted-foreground">{description}</p>
          
          {parameters && parameters.length > 0 && (
            <div>
              <h4 className="text-sm font-medium mb-2">Parameters</h4>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="text-left p-2">Name</th>
                      <th className="text-left p-2">Type</th>
                      <th className="text-left p-2">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parameters.map((param) => (
                      <tr key={param.name} className="border-t">
                        <td className="p-2 font-mono">
                          {param.name}
                          {param.required && <span className="text-red-500 ml-1">*</span>}
                        </td>
                        <td className="p-2 text-muted-foreground">{param.type}</td>
                        <td className="p-2">{param.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Tabs defaultValue="curl" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="curl">cURL</TabsTrigger>
              <TabsTrigger value="response">Response</TabsTrigger>
            </TabsList>
            <TabsContent value="curl" className="mt-4">
              <CodeBlock code={curlExample} language="bash" />
            </TabsContent>
            <TabsContent value="response" className="mt-4">
              <CodeBlock code={responseExample} language="json" />
            </TabsContent>
          </Tabs>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};

const ApiDocs = () => {
  const navigate = useNavigate();

  const authenticationSection = (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Authentication
          </CardTitle>
          <CardDescription>
            วิธีการ authenticate สำหรับเรียกใช้ REST API (Express)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="text-lg font-medium mb-2">Required Headers</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Endpoint ที่ต้อง login ต้องส่ง header:
            </p>
            <CodeBlock
              code={`Authorization: Bearer {access_token}
Content-Type: application/json`}
              title="Required Headers"
            />
          </div>

          <div>
            <h3 className="text-lg font-medium mb-2">Step 1: Login เพื่อรับ Access Token</h3>
            <CodeBlock
              code={`curl -X POST "${API_BASE_URL}/api/auth/login" \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "user@example.com",
    "password": "your-password"
  }'`}
              title="Login Request"
            />
          </div>

          <div>
            <h3 className="text-lg font-medium mb-2">Login Response</h3>
            <CodeBlock
              code={`{
  "session": {
    "user": { "id": "...", "email": "user@example.com" },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "...",
    "expiresAt": 1736500000
  }
}`}
              language="json"
              title="Response"
            />
          </div>

          <div>
            <h3 className="text-lg font-medium mb-2">Step 2: Refresh Token (เมื่อ Token หมดอายุ)</h3>
            <CodeBlock
              code={`curl -X POST "${API_BASE_URL}/api/auth/refresh" \\
  -H "Content-Type: application/json" \\
  -d '{
    "refreshToken": "your-refresh-token"
  }'`}
              title="Refresh Token Request"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const restApiSection = (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            REST API (Express + MSSQL)
          </CardTitle>
          <CardDescription>
            Backend API สำหรับระบบใบกำกับภาษี
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm font-medium">Base URL</p>
            <code className="text-sm">{API_BASE_URL}/api</code>
          </div>

          <EndpointCard
            method="GET"
            path="/invoice-requests"
            description="ดึงรายการคำขอใบกำกับภาษีพร้อม filters และ pagination"
            requiresAuth={true}
            parameters={[
              { name: 'status', type: 'string', description: 'pending, completed, cancelled' },
              { name: 'posTaxId', type: 'string', description: 'เลขผู้เสียภาษีร้านค้า (13 หลัก)' },
              { name: 'branchNo', type: 'string', description: 'เลขสาขา (5 หลัก)' },
              { name: 'startDate', type: 'string', description: 'วันที่เริ่มต้น (YYYY-MM-DD)' },
              { name: 'endDate', type: 'string', description: 'วันที่สิ้นสุด (YYYY-MM-DD)' },
              { name: 'page', type: 'integer', description: 'หมายเลขหน้า (default: 1)' },
              { name: 'limit', type: 'integer', description: 'จำนวนต่อหน้า (default: 20)' },
            ]}
            curlExample={`curl -X GET "${API_BASE_URL}/api/invoice-requests?posTaxId=0105556123456&status=pending&startDate=2025-01-01&endDate=2025-01-31&page=1&limit=50" \\
  -H "Authorization: Bearer {access_token}" \\
  -H "Content-Type: application/json"`}
            responseExample={`// Success Response (application/json)
{
  "success": true,
  "data": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "shortInvoiceNo": "INV-2025-0001",
      "branchNo": "00001",
      "invoiceDate": "2025-01-10",
      "amount": 1070.0,
      "totalAmount": 1070.0,
      "status": "pending",
      "channel": "WEB",
      "pdfUrl": null,
      "createdAt": "2025-01-10T10:30:00Z",
      "updatedAt": "2025-01-10T10:30:00Z",
      "buyer": {
        "entityType": "company",
        "companyName": "บริษัท ตัวอย่าง จำกัด",
        "companyTaxId": "0105556123456",
        "branchNumber": "00000",
        "branchName": "สำนักงานใหญ่",
        "addressLine": "123 ถนนสุขุมวิท",
        "subDistrict": "คลองเตย",
        "district": "คลองเตย",
        "province": "กรุงเทพมหานคร",
        "zipCode": "10110",
        "phone": "021234567",
        "email": "buyer@example.com"
      },
      "formattedBuyerAddress": "123 ถนนสุขุมวิท ต.คลองเตย อ.คลองเตย จ.กรุงเทพมหานคร 10110",
      "buyerDisplayName": "บริษัท ตัวอย่าง จำกัด (สำนักงานใหญ่ - สาขา 00000)",
      "buyerTaxId": "0105556123456",
      "store": {
        "posTaxId": "0105556123456",
        "branchNo": "00001",
        "storeName": "ร้านค้าตัวอย่าง",
        "branchName": "สาขา 1",
        "addressLine": "99 ถนนสุขุมวิท",
        "subDistrict": "บางนา",
        "district": "บางนา",
        "province": "กรุงเทพมหานคร",
        "zipCode": "10260",
        "phone": "021234567",
        "email": "store@example.com"
      },
      "formattedStoreAddress": "99 ถนนสุขุมวิท ต.บางนา อ.บางนา จ.กรุงเทพมหานคร 10260"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 100,
    "totalPages": 2
  },
  "filters": {
    "status": "pending",
    "posTaxId": "0105556123456",
    "branchNo": "00001",
    "startDate": "2025-01-01",
    "endDate": "2025-01-31",
    "buyerTaxId": null
  }
}

// Error Response (application/problem+json - RFC7807)
{
  "type": "https://example.com/errors/invalid-token",
  "title": "Invalid or Expired Token",
  "status": 401,
  "detail": "The provided access token is invalid or has expired.",
  "instance": "/functions/v1/get-invoice-requests"
}`}
          />

          <EndpointCard
            method="GET"
            path="/invoice-requests (with filters)"
            description="ดึงรายการคำขอใบกำกับภาษีของร้านค้า (ใช้ filters: posTaxId, startDate, endDate)"
            requiresAuth={true}
            parameters={[
              { name: 'posTaxId', type: 'string', description: 'เลขผู้เสียภาษีร้านค้า (13 หลัก)' },
              { name: 'branchNo', type: 'string', description: 'เลขสาขา (5 หลัก)' },
              { name: 'startDate', type: 'date', description: 'วันที่เริ่มต้น (YYYY-MM-DD)' },
              { name: 'endDate', type: 'date', description: 'วันที่สิ้นสุด (YYYY-MM-DD)' },
              { name: 'mode', type: 'string', description: 'total (default) หรือ daily' },
            ]}
            curlExample={`# สรุปข้อมูลร้าน (ใช้ Dashboard หรือ Report endpoints)
curl -X GET "${API_BASE_URL}/api/invoice-requests?posTaxId=0105556123456&startDate=2025-01-01&endDate=2025-01-31" \\
  -H "Authorization: Bearer {access_token}" \\
  -H "Content-Type: application/json"`}
            responseExample={`// Total Mode Response (application/json)
{
  "success": true,
  "mode": "total",
  "data": [
    {
      "posTaxId": "0105556123456",
      "storeName": "ร้านค้าตัวอย่าง",
      "branchNumber": "00001",
      "branchName": "สาขา 1",
      "totalInvoices": 150,
      "totalAmount": 500000.0,
      "totalUniqueBuyers": 75,
      "statusBreakdown": {
        "pending": 10,
        "completed": 135,
        "cancelled": 5
      }
    }
  ],
  "filters": {
    "posTaxId": "0105556123456",
    "branchNo": "00001",
    "startDate": "2025-01-01",
    "endDate": "2025-01-31"
  }
}

// Daily Mode Response (application/json)
{
  "success": true,
  "mode": "daily",
  "data": [
    {
      "summaryDate": "2025-01-10",
      "posTaxId": "0105556123456",
      "storeName": "ร้านค้าตัวอย่าง",
      "branchNumber": "00001",
      "branchName": "สาขา 1",
      "totalInvoices": 25,
      "totalAmount": 75000.0,
      "totalUniqueBuyers": 20,
      "statusBreakdown": {
        "pending": 2,
        "completed": 22,
        "cancelled": 1
      }
    }
  ],
  "filters": {
    "posTaxId": "0105556123456",
    "startDate": "2025-01-01",
    "endDate": "2025-01-31"
  }
}

// Error Response (application/problem+json - RFC7807)
{
  "type": "https://example.com/errors/database-function-error",
  "title": "Database Function Error",
  "status": 500,
  "detail": "An unexpected error occurred while generating total store summary.",
  "instance": "/functions/v1/get-pos-store-summary"
}`}
          />

          <EndpointCard
            method="POST"
            path="/dbd-lookup"
            description="ค้นหาข้อมูลบริษัทจาก DBD (กรมพัฒนาธุรกิจการค้า)"
            requiresAuth={false}
            parameters={[
              { name: 'juristicId', type: 'string', description: 'เลขทะเบียนนิติบุคคล 13 หลัก', required: true },
            ]}
            curlExample={`curl -X POST "${API_BASE_URL}/api/registry/dbd-lookup" \\
  -H "Content-Type: application/json" \\
  -d '{
    "juristicId": "0105556123456"
  }'`}
            responseExample={`// Success Response (application/json)
{
  "companyTaxId": "0105556123456",
  "companyName": "บริษัท ตัวอย่าง จำกัด",
  "branchNumber": "00000",
  "branchName": "สำนักงานใหญ่",
  "addressLine": "123 อาคารตัวอย่าง ชั้น 5",
  "villageNo": "",
  "road": "ถนนสีลม",
  "subDistrict": "สีลม",
  "district": "บางรัก",
  "province": "กรุงเทพมหานคร",
  "zipCode": "",
  "registrationDate": "2012-01-15"
}

// Error Response (application/problem+json - RFC7807)
{
  "type": "https://example.com/errors/company-not-found",
  "title": "Company Not Found",
  "status": 404,
  "detail": "ไม่พบข้อมูลบริษัท",
  "instance": "/functions/v1/dbd-lookup"
}`}
          />

          <EndpointCard
            method="POST"
            path="/rd-vat-lookup"
            description="ค้นหาข้อมูล VAT จากกรมสรรพากร"
            requiresAuth={false}
            parameters={[
              { name: 'taxId', type: 'string', description: 'เลขประจำตัวผู้เสียภาษี 13 หลัก', required: true },
              { name: 'branchNumber', type: 'string', description: 'เลขสาขา (default: 00000)' },
            ]}
            curlExample={`curl -X POST "${API_BASE_URL}/api/registry/rd-vat-lookup" \\
  -H "Content-Type: application/json" \\
  -d '{
    "taxId": "0105556123456",
    "branchNumber": "00000"
  }'`}
            responseExample={`// Success Response (application/json)
{
  "companyTaxId": "0105556123456",
  "companyName": "บริษัท ตัวอย่าง จำกัด",
  "branchNumber": "00000",
  "branchName": "สำนักงานใหญ่",
  "addressLine": "เลขที่ 123 อาคารตัวอย่าง ชั้น 5 ห้อง 501",
  "villageNo": "",
  "road": "ถนนสีลม",
  "subDistrict": "สีลม",
  "district": "บางรัก",
  "province": "กรุงเทพมหานคร",
  "zipCode": "10500",
  "registrationDate": "2012-01-15"
}

// Error Response (application/problem+json - RFC7807)
{
  "type": "https://example.com/errors/invalid-tax-id",
  "title": "Invalid Tax ID",
  "status": 400,
  "detail": "รูปแบบเลขประจำตัวผู้เสียภาษีไม่ถูกต้อง กรุณากรอกตัวเลข 13 หลัก",
  "instance": "/functions/v1/rd-vat-lookup",
  "errors": {
    "taxId": [
      "Tax ID must be exactly 13 digits."
    ]
  }
}`}
          />
        </CardContent>
      </Card>
    </div>
  );

  const databaseSection = (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Database Schema
          </CardTitle>
          <CardDescription>
            โครงสร้างตารางฐานข้อมูล MSSQL (อ้างอิง docs/mssql-schema.sql)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="text-lg font-medium mb-2">Tables</h3>
            <div className="space-y-4">
              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium p-2 hover:bg-muted rounded">
                  <ChevronRight className="h-4 w-4" />
                  pos_stores
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CodeBlock
                    code={`CREATE TABLE pos_stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pos_tax_id TEXT NOT NULL,
  store_name TEXT NOT NULL,
  branch_number TEXT DEFAULT '00000',
  branch_name TEXT DEFAULT 'สำนักงานใหญ่',
  address_line TEXT,
  village_no TEXT,
  road TEXT,
  sub_district TEXT,
  district TEXT,
  province TEXT,
  zip_code TEXT,
  phone TEXT,
  email TEXT,
  support_message TEXT,
  invoice_type TEXT DEFAULT 'full_tax_invoice',
  logo_url TEXT,
  max_backdate_days INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(pos_tax_id, branch_number)
);`}
                    language="sql"
                  />
                </CollapsibleContent>
              </Collapsible>

              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium p-2 hover:bg-muted rounded">
                  <ChevronRight className="h-4 w-4" />
                  invoice_requests
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CodeBlock
                    code={`CREATE TABLE invoice_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  short_invoice_no TEXT NOT NULL,
  invoice_date DATE NOT NULL,
  amount NUMERIC DEFAULT 0,
  pos_tax_id TEXT NOT NULL,
  branch_no TEXT DEFAULT '00000',
  buyer_id UUID REFERENCES buyer_profiles(id),
  status TEXT DEFAULT 'pending', -- pending, completed, cancelled
  channel TEXT DEFAULT 'WEB', -- WEB, LINE
  oa_id TEXT,
  liff_id TEXT,
  pdf_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(short_invoice_no, pos_tax_id, branch_no)
);`}
                    language="sql"
                  />
                </CollapsibleContent>
              </Collapsible>

              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium p-2 hover:bg-muted rounded">
                  <ChevronRight className="h-4 w-4" />
                  buyer_profiles
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CodeBlock
                    code={`CREATE TABLE buyer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL, -- individual, company
  pos_tax_id TEXT NOT NULL,
  -- Individual fields
  citizen_id TEXT,
  full_name TEXT,
  -- Company fields
  company_type TEXT,
  company_name TEXT,
  company_tax_id TEXT,
  branch_number TEXT DEFAULT '00000',
  branch_name TEXT DEFAULT 'สำนักงานใหญ่',
  -- Address fields
  address_line TEXT NOT NULL,
  village_no TEXT,
  road TEXT,
  sub_district TEXT NOT NULL,
  district TEXT NOT NULL,
  province TEXT NOT NULL,
  zip_code TEXT NOT NULL,
  -- Contact fields
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  line_user_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);`}
                    language="sql"
                  />
                </CollapsibleContent>
              </Collapsible>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-medium mb-2">Database Functions</h3>
            <div className="space-y-4">
              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium p-2 hover:bg-muted rounded">
                  <ChevronRight className="h-4 w-4" />
                  get_pos_store_summary
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CodeBlock
                    code={`-- Returns aggregated summary for POS stores
SELECT get_pos_store_summary(
  p_pos_tax_id := '0105556123456',
  p_branch_number := '00001',
  p_start_date := '2025-01-01',
  p_end_date := '2025-01-31'
);

-- Returns:
-- pos_tax_id, store_name, branch_number, branch_name,
-- total_invoices, total_amount, total_unique_buyers,
-- pending_count, completed_count, cancelled_count`}
                    language="sql"
                  />
                </CollapsibleContent>
              </Collapsible>

              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium p-2 hover:bg-muted rounded">
                  <ChevronRight className="h-4 w-4" />
                  get_pos_store_summary_daily
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CodeBlock
                    code={`-- Returns daily breakdown summary for POS stores
SELECT get_pos_store_summary_daily(
  p_pos_tax_id := '0105556123456',
  p_branch_number := NULL, -- Optional: filter by branch
  p_start_date := '2025-01-01',
  p_end_date := '2025-01-31'
);

-- Returns same fields as get_pos_store_summary
-- plus: summary_date (DATE)`}
                    language="sql"
                  />
                </CollapsibleContent>
              </Collapsible>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FileText className="h-8 w-8" />
              API Documentation
            </h1>
            <p className="text-muted-foreground mt-1">
              Tax Invoice System - REST API (Express + MSSQL)
            </p>
          </div>
        </div>

        <Tabs defaultValue="auth" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="auth" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              Authentication
            </TabsTrigger>
            <TabsTrigger value="api" className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              REST API
            </TabsTrigger>
            <TabsTrigger value="database" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              Database
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[calc(100vh-250px)]">
            <TabsContent value="auth" className="mt-0">
              {authenticationSection}
            </TabsContent>
            <TabsContent value="api" className="mt-0">
              {restApiSection}
            </TabsContent>
            <TabsContent value="database" className="mt-0">
              {databaseSection}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </div>
    </div>
  );
};

export default ApiDocs;
