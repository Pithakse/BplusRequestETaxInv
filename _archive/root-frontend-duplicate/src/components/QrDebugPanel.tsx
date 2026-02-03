import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle, Copy, XCircle } from "lucide-react";
import { QrParseResult } from "@/lib/qr-utils";
import { toast } from "sonner";

interface QrDebugPanelProps {
  parseResult: QrParseResult;
  validationError?: string;
  databaseError?: string;
}

export const QrDebugPanel = ({ parseResult, validationError, databaseError }: QrDebugPanelProps) => {
  const handleCopyUrl = () => {
    navigator.clipboard.writeText(parseResult.rawUrl);
    toast.success("คัดลอก URL สำเร็จ");
  };

  const hasError = !parseResult.success || validationError || databaseError;

  return (
    <Card className="p-6 mb-6 bg-slate-50 border-2">
      <div className="flex items-start gap-3 mb-4">
        {hasError ? (
          <XCircle className="w-6 h-6 text-destructive mt-1 flex-shrink-0" />
        ) : (
          <CheckCircle className="w-6 h-6 text-green-600 mt-1 flex-shrink-0" />
        )}
        <div className="flex-1">
          <h3 className="text-lg font-semibold mb-2">
            {hasError ? "❌ ตรวจสอบข้อมูล QR Code ไม่สำเร็จ" : "✅ อ่าน QR Code สำเร็จ"}
          </h3>
        </div>
      </div>

      {/* URL */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-slate-700">URL ที่ได้รับ:</p>
          <Button variant="outline" size="sm" onClick={handleCopyUrl}>
            <Copy className="w-4 h-4 mr-2" />
            คัดลอก URL
          </Button>
        </div>
        <div className="bg-white p-3 rounded border text-xs break-all font-mono">
          {parseResult.rawUrl}
        </div>
      </div>

      {/* Encoded Data */}
      {parseResult.hasDataParam && parseResult.encodedData && (
        <div className="mb-4">
          <p className="text-sm font-semibold text-slate-700 mb-2">
            ข้อมูลที่เข้ารหัส (Base64):
          </p>
          <div className="bg-white p-3 rounded border text-xs break-all font-mono max-h-20 overflow-y-auto">
            {parseResult.encodedData}
          </div>
        </div>
      )}

      {/* Decoded Data */}
      {parseResult.decoded && (
        <div className="mb-4">
          <p className="text-sm font-semibold text-slate-700 mb-2">
            ข้อมูลที่ถอดรหัสได้:
          </p>
          <div className="bg-white p-3 rounded border text-xs break-all font-mono">
            {parseResult.decoded}
          </div>
        </div>
      )}

      {/* Parsed JSON */}
      {parseResult.parsedJson && (
        <div className="mb-4">
          <p className="text-sm font-semibold text-slate-700 mb-2">
            ข้อมูลที่แปลงได้:
          </p>
          <div className="bg-white p-3 rounded border">
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div className="flex">
                <span className="font-semibold w-40">เลขที่ใบกำกับย่อ:</span>
                <span className={parseResult.parsedJson.shortInvoiceNo ? "text-green-600" : "text-red-600"}>
                  {parseResult.parsedJson.shortInvoiceNo || "❌ ไม่พบ"}
                </span>
              </div>
              <div className="flex">
                <span className="font-semibold w-40">วันที่ออกใบกำกับ:</span>
                <span className={parseResult.parsedJson.invoiceDate ? "text-green-600" : "text-red-600"}>
                  {parseResult.parsedJson.invoiceDate || "❌ ไม่พบ"}
                </span>
              </div>
              <div className="flex">
                <span className="font-semibold w-40">ยอดเงิน:</span>
                <span className={parseResult.parsedJson.amount ? "text-green-600" : "text-red-600"}>
                  {parseResult.parsedJson.amount ? `${parseResult.parsedJson.amount} บาท` : "❌ ไม่พบ"}
                </span>
              </div>
              <div className="flex">
                <span className="font-semibold w-40">เลขผู้เสียภาษี:</span>
                <span className={parseResult.parsedJson.posTaxId ? "text-green-600" : "text-red-600"}>
                  {parseResult.parsedJson.posTaxId || "❌ ไม่พบ"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Errors */}
      {parseResult.error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>ข้อผิดพลาดในการอ่าน QR Code</AlertTitle>
          <AlertDescription>{parseResult.error}</AlertDescription>
        </Alert>
      )}

      {validationError && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>ข้อมูลไม่ถูกต้อง</AlertTitle>
          <AlertDescription>{validationError}</AlertDescription>
        </Alert>
      )}

      {databaseError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>เลขกำกับนี้เคยใช้แล้ว</AlertTitle>
          <AlertDescription>
            <p className="mb-2">{databaseError}</p>
            <Button 
              onClick={() => window.location.href = window.location.pathname}
              variant="outline"
              size="sm"
              className="mt-2"
            >
              ออกจากโปรแกรม
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {parseResult.success && !validationError && !databaseError && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertTitle className="text-green-800">ข้อมูลถูกต้อง</AlertTitle>
          <AlertDescription className="text-green-700">
            ระบบได้อ่านและตรวจสอบข้อมูล QR Code เรียบร้อยแล้ว
          </AlertDescription>
        </Alert>
      )}
    </Card>
  );
};
