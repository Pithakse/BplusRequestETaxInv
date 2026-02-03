import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import liff from '@line/liff';
import { ProgressBar } from "@/components/ProgressBar";
import { Step1ShortInvoice } from "@/components/steps/Step1ShortInvoice";
import { StepTouristInfo } from "@/components/steps/StepTouristInfo";
import { StepTouristItems } from "@/components/steps/StepTouristItems";
import { StepTouristReview } from "@/components/steps/StepTouristReview";
import { SuccessPage } from "@/components/steps/SuccessPage";
import { QrLoadingScreen } from "@/components/QrLoadingScreen";
import { QrDebugPanel } from "@/components/QrDebugPanel";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ShortInvoiceData, TouristData, TouristVatRefundItem, TouristVatRefundRequest } from "@/types/invoice";
import { FileText, ShieldCheck, Loader2, Download } from "lucide-react";
import { parseQrCodeFromUrl, QrParseResult } from "@/lib/qr-utils";
import { validateTaxId } from "@/lib/validation";
import { posStoreService } from "@/services/pos-store.service";
import { invoiceService } from "@/services/invoice.service";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { touristVatRefundService } from "@/services/tourist-vat-refund.service";

const STEPS = [
  { labelKey: "progress.step1" },
  { labelKey: "progress.step2" },
  { labelKey: "progress.step3" },
  { labelKey: "progress.step4" },
];

const TouristVatRefund = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [shortInvoiceData, setShortInvoiceData] = useState<ShortInvoiceData>();
  const [touristData, setTouristData] = useState<TouristData>();
  const [items, setItems] = useState<TouristVatRefundItem[]>([]);
  const [invoiceNo, setInvoiceNo] = useState<string>("");
  const [invoiceDate, setInvoiceDate] = useState<string>("");
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isLoadingQr, setIsLoadingQr] = useState(false);
  const [qrParseResult, setQrParseResult] = useState<QrParseResult | null>(null);
  const [qrValidationError, setQrValidationError] = useState<string>("");
  const [qrDatabaseError, setQrDatabaseError] = useState<string>("");
  const [qrExistingState, setQrExistingState] = useState<'in_progress' | 'download' | null>(null);
  const [qrDownloadUrl, setQrDownloadUrl] = useState<string | null>(null);
  const [lineContext, setLineContext] = useState<{ oaId?: string; liffId?: string }>({});
  const [isFromQr, setIsFromQr] = useState(false);

  // CRITICAL: Clear any existing auth tokens on mount for anonymous access
  useEffect(() => {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.includes('auth')) {
        localStorage.removeItem(key);
      }
    });
  }, []);

  // Initialize LIFF on mount
  useEffect(() => {
    const initLiff = async () => {
      try {
        const liffId = import.meta.env.VITE_LIFF_ID;
        if (liffId) {
          await liff.init({ liffId });
          
          if (liff.isInClient()) {
            const context = liff.getContext();
            setLineContext({
              oaId: context?.userId,
              liffId: liffId
            });
          }
        }
      } catch (error) {
        console.error('LIFF initialization failed:', error);
      }
    };
    
    initLiff();
  }, []);

  // Check for QR Code data on mount
  useEffect(() => {
    const parseResult = parseQrCodeFromUrl();
    
    // Store parse result for debugging
    if (parseResult.hasDataParam) {
      setQrParseResult(parseResult);
    }
    
    if (!parseResult.success || !parseResult.data) {
      // Parse failed - stay on Step 1 and show Debug Panel
      setIsLoadingQr(false);
      return;
    }
    
    const qrData = parseResult.data;
    setIsLoadingQr(true);
    
    // Validate Tax ID
    if (!validateTaxId(qrData.posTaxId)) {
      setQrValidationError(`เลขผู้เสียภาษีไม่ถูกต้อง: ${qrData.posTaxId} (ต้องเป็น 13 หลักและผ่าน check digit)`);
      setIsLoadingQr(false);
      return;
    }
    
    // Check request status (existing: in progress vs document ready for download)
    invoiceService.getShortInvoiceStatus(qrData.shortInvoiceNo, qrData.posTaxId, qrData.branchNo)
      .then((status) => {
        if (status.exists && status.hasDocument && status.downloadUrl) {
          setQrExistingState('download');
          setQrDownloadUrl(status.downloadUrl);
          window.history.replaceState({}, '', window.location.pathname);
          setQrParseResult(null);
          setIsLoadingQr(false);
          return;
        }
        if (status.exists && !status.hasDocument) {
          setQrExistingState('in_progress');
          window.history.replaceState({}, '', window.location.pathname);
          setQrParseResult(null);
          setIsLoadingQr(false);
          return;
        }

        // No existing request - validate POS Store and check invoice_mode
        return posStoreService.validatePosStore(qrData.posTaxId, qrData.branchNo)
          .then(async (posValidation) => {
            if (!posValidation.isValid) {
              setQrValidationError(
                `เลขผู้เสียภาษี ${qrData.posTaxId} สาขา ${qrData.branchNo} ไม่มีในระบบหรือถูกปิดการใช้งาน`
              );
              setIsLoadingQr(false);
              return;
            }

            if (posValidation.invoiceMode !== 'tourist_only' && posValidation.invoiceMode !== 'both') {
              setQrValidationError(
                `ร้านค้านี้ไม่รองรับการขอ e-VAT Refund for Tourist (invoice_mode: ${posValidation.invoiceMode})`
              );
              setIsLoadingQr(false);
              return;
            }

            const maxBackdateDays = posValidation.maxBackdateDays ?? 1;
            const today = new Date();
            const todayStr = today.toISOString().split('T')[0];
            const minDate = new Date(today);
            minDate.setDate(minDate.getDate() - maxBackdateDays);
            const minDateStr = minDate.toISOString().split('T')[0];

            if (qrData.invoiceDate < minDateStr || qrData.invoiceDate > todayStr) {
              const dateMessage = maxBackdateDays === 0 
                ? "วันที่ใบกำกับภาษีต้องเป็นวันนี้เท่านั้น"
                : `วันที่ใบกำกับภาษีต้องไม่เกิน ${maxBackdateDays} วันย้อนหลังจากวันนี้`;
              setQrValidationError(dateMessage);
              setIsLoadingQr(false);
              return;
            }
            
            setShortInvoiceData(qrData);
            setInvoiceNo(qrData.shortInvoiceNo);
            setInvoiceDate(qrData.invoiceDate);
            setCurrentStep(2);
            setIsFromQr(true);
            toast.success("โหลดข้อมูลจาก QR Code สำเร็จ");
            window.history.replaceState({}, '', window.location.pathname);
            setQrParseResult(null);
            setIsLoadingQr(false);
          });
      })
      .catch((error) => {
        console.error('QR Processing: Database error:', error);
        setQrDatabaseError(`เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล: ${error.message}`);
        setIsLoadingQr(false);
      });
  }, []);

  const handleStep1Next = (data: ShortInvoiceData) => {
    setShortInvoiceData(data);
    setInvoiceNo(data.shortInvoiceNo);
    setInvoiceDate(data.invoiceDate);
    setCurrentStep(2);
  };

  const handleStep2Next = (data: TouristData) => {
    setTouristData(data);
    setCurrentStep(3);
  };

  const handleStep3Next = (itemsData: TouristVatRefundItem[], total: number) => {
    setItems(itemsData);
    setTotalAmount(total);
    setCurrentStep(4);
  };

  const handleSubmit = async () => {
    if (!shortInvoiceData || !touristData || !items.length) {
      toast.error("กรุณากรอกข้อมูลให้ครบถ้วน");
      return;
    }

    try {
      const request: TouristVatRefundRequest = {
        shortInvoice: shortInvoiceData,
        tourist: touristData,
        items: items,
        invoiceNo: invoiceNo,
        invoiceDate: invoiceDate,
        totalAmount: totalAmount,
        channel: lineContext.oaId ? "LINE" : "WEB",
        oaId: lineContext.oaId,
        liffId: lineContext.liffId
      };

      await touristVatRefundService.createTouristVatRefund(request);
      toast.success("บันทึกข้อมูลสำเร็จ");
      setIsComplete(true);
    } catch (error: any) {
      console.error('Submit error:', error);
      toast.error(error.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล");
    }
  };

  if (isLoadingQr) {
    return <QrLoadingScreen />;
  }

  if (qrExistingState === 'in_progress') {
    return (
      <div className="min-h-screen bg-background py-8 px-4">
        <div className="max-w-md mx-auto flex flex-col items-center gap-4 text-center">
          <div className="rounded-full bg-amber-100 dark:bg-amber-900/30 p-4">
            <Loader2 className="h-12 w-12 text-amber-600 dark:text-amber-400 animate-spin" />
          </div>
          <h2 className="text-xl font-semibold">กำลังดำเนินการ</h2>
          <p className="text-muted-foreground">คำขอนี้อยู่ระหว่างจัดเตรียม ไม่สามารถบันทึกใหม่ได้</p>
          <Button variant="outline" onClick={() => setQrExistingState(null)}>กลับไปกรอกข้อมูลใหม่</Button>
        </div>
      </div>
    );
  }
  if (qrExistingState === 'download' && qrDownloadUrl) {
    return (
      <div className="min-h-screen bg-background py-8 px-4">
        <div className="max-w-md mx-auto flex flex-col items-center gap-4 text-center">
          <div className="rounded-full bg-green-100 dark:bg-green-900/30 p-4">
            <Download className="h-12 w-12 text-green-600 dark:text-green-400" />
          </div>
          <h2 className="text-xl font-semibold">เอกสารจัดส่งแล้ว</h2>
          <p className="text-muted-foreground">คุณสามารถดาวน์โหลดเอกสารได้ที่นี่</p>
          <Button asChild>
            <a href={qrDownloadUrl} target="_blank" rel="noopener noreferrer" download>
              <Download className="mr-2 h-4 w-4" /> ดาวน์โหลดเอกสาร
            </a>
          </Button>
          <Button variant="outline" onClick={() => { setQrExistingState(null); setQrDownloadUrl(null); }}>กลับไปกรอกข้อมูลใหม่</Button>
        </div>
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="min-h-screen bg-background py-8 px-4">
        <SuccessPage 
          isFromQr={isFromQr} 
          posTaxId={shortInvoiceData?.posTaxId} 
          branchNo={shortInvoiceData?.branchNo}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      {/* Top-right controls: Language switcher + Admin login */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
        <LanguageSwitcher />
        <Button 
          onClick={() => navigate('/auth')}
          variant="outline"
          size="sm"
        >
          <ShieldCheck className="mr-2 h-4 w-4" />
          Admin
        </Button>
      </div>

      {/* Header */}
      <header className="bg-primary text-primary-foreground py-6 px-4 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <FileText className="w-8 h-8" />
          <div>
            <h1 className="text-2xl font-bold">ระบบขอ e-VAT Refund for Tourist</h1>
            <p className="text-sm text-primary-foreground/90">Tourist VAT Refund Request System</p>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="bg-card border-b">
        <ProgressBar currentStep={currentStep} steps={STEPS} />
      </div>

      {/* Content */}
      <main className="py-8 px-4">
        {currentStep === 1 && (
          <>
            {qrParseResult && (
              <div className="max-w-4xl mx-auto">
                <QrDebugPanel 
                  parseResult={qrParseResult}
                  validationError={qrValidationError}
                  databaseError={qrDatabaseError}
                />
              </div>
            )}
            <Step1ShortInvoice
              onNext={handleStep1Next}
              initialData={shortInvoiceData}
            />
          </>
        )}
        {currentStep === 2 && (
          <StepTouristInfo
            onNext={handleStep2Next}
            onBack={() => setCurrentStep(1)}
            initialData={touristData}
          />
        )}
        {currentStep === 3 && (
          <StepTouristItems
            onNext={handleStep3Next}
            onBack={() => setCurrentStep(2)}
            initialItems={items}
            invoiceNo={invoiceNo}
            invoiceDate={invoiceDate}
          />
        )}
        {currentStep === 4 && shortInvoiceData && touristData && items.length > 0 && (
          <StepTouristReview
            shortInvoice={shortInvoiceData}
            tourist={touristData}
            items={items}
            invoiceNo={invoiceNo}
            invoiceDate={invoiceDate}
            totalAmount={totalAmount}
            onBack={() => setCurrentStep(3)}
            onSubmit={handleSubmit}
            lineContext={lineContext}
          />
        )}
      </main>
    </div>
  );
};

export default TouristVatRefund;
