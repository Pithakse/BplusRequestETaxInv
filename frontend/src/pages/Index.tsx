import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import liff from '@line/liff';
import { ProgressBar } from "@/components/ProgressBar";
import { Step1ShortInvoice } from "@/components/steps/Step1ShortInvoice";
import { Step2BuyerProfile } from "@/components/steps/Step2BuyerProfile";
import { Step3Review } from "@/components/steps/Step3Review";
import { SuccessPage } from "@/components/steps/SuccessPage";
import { QrLoadingScreen } from "@/components/QrLoadingScreen";
import { QrDebugPanel } from "@/components/QrDebugPanel";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ShortInvoiceData, BuyerData } from "@/types/invoice";
import { FileText, ShieldCheck } from "lucide-react";
import { parseQrCodeFromUrl, QrParseResult } from "@/lib/qr-utils";
import { validateTaxId } from "@/lib/validation";
import { invoiceService } from "@/services/invoice.service";
import { posStoreService } from "@/services/pos-store.service";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useLanguage } from "@/contexts/LanguageContext";

const STEPS = [
  { labelKey: "progress.step1" },
  { labelKey: "progress.step2" },
  { labelKey: "progress.step3" },
];

const Index = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [shortInvoiceData, setShortInvoiceData] = useState<ShortInvoiceData>();
  const [buyerData, setBuyerData] = useState<BuyerData>();
  const [isComplete, setIsComplete] = useState(false);
  const [isLoadingQr, setIsLoadingQr] = useState(false);
  const [qrParseResult, setQrParseResult] = useState<QrParseResult | null>(null);
  const [qrValidationError, setQrValidationError] = useState<string>("");
  const [qrDatabaseError, setQrDatabaseError] = useState<string>("");
  const [lineContext, setLineContext] = useState<{ oaId?: string; liffId?: string }>({});
  const [isFromQr, setIsFromQr] = useState(false);
  const [invoiceMode, setInvoiceMode] = useState<'tax_only' | 'tourist_only' | 'both' | null>(null);
  const [requestType, setRequestType] = useState<'tax_invoice' | 'tourist_refund'>('tax_invoice');
  const { t } = useLanguage();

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
    
    // Check duplicate invoice
    invoiceService.checkInvoiceExists(qrData.shortInvoiceNo, qrData.posTaxId, qrData.branchNo)
      .then(async (exists) => {
        if (exists) {
          setQrDatabaseError(`เลขที่ใบกำกับภาษีนี้ (สาขา ${qrData.branchNo}) เคยถูกใช้แล้ว`);
          setIsLoadingQr(false);
          return;
        }
        
          // Validate POS Store และวันที่ตาม max_backdate_days
          try {
            const posValidation = await posStoreService.validatePosStore(
              qrData.posTaxId, 
              qrData.branchNo
            );

            if (!posValidation.isValid) {
              setQrValidationError(
                `เลขผู้เสียภาษี ${qrData.posTaxId} สาขา ${qrData.branchNo} ไม่มีในระบบหรือถูกปิดการใช้งาน`
              );
              setIsLoadingQr(false);
              return;
            }

            // Check invoice_mode - ถ้าเป็น tourist_only ให้ redirect ไป TouristVatRefund
            if (posValidation.invoiceMode === 'tourist_only') {
              // Redirect to tourist VAT refund page with QR data
              const qrParams = new URLSearchParams({
                data: JSON.stringify(qrData)
              });
              navigate(`/tourist-vat-refund?${qrParams.toString()}`);
              setIsLoadingQr(false);
              return;
            }

            // ถ้าเป็น tax_only หรือ both ให้ดำเนินการต่อ
            if (posValidation.invoiceMode !== 'tax_only' && posValidation.invoiceMode !== 'both') {
              setQrValidationError(
                `ร้านค้านี้ไม่รองรับการขอใบกำกับภาษีเต็มรูป (invoice_mode: ${posValidation.invoiceMode})`
              );
              setIsLoadingQr(false);
              return;
            }

            // Store invoice_mode for later use
            setInvoiceMode(posValidation.invoiceMode || 'tax_only');

            // Validate invoice date ตาม max_backdate_days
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
          } catch (error) {
            console.error('QR Processing: POS validation error:', error);
            setQrDatabaseError('ไม่สามารถตรวจสอบข้อมูลร้านค้าได้');
            setIsLoadingQr(false);
            return;
          }
        
        // Success - bypass to Step 2
        setShortInvoiceData(qrData);
        setCurrentStep(2);
        setIsFromQr(true);
        toast.success("โหลดข้อมูลจาก QR Code สำเร็จ");
        
        // Clear query parameters and debug state
        window.history.replaceState({}, '', window.location.pathname);
        setQrParseResult(null);
        setIsLoadingQr(false);
      })
      .catch((error) => {
        console.error('QR Processing: Database error:', error);
        setQrDatabaseError(`เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล: ${error.message}`);
        setIsLoadingQr(false);
      });
  }, []);

  const handleStep1Next = async (data: ShortInvoiceData) => {
    // Validate POS Store and check invoice_mode supports the selected request type
    try {
      const posValidation = await posStoreService.validatePosStore(data.posTaxId, data.branchNo);

      if (!posValidation.isValid) {
        toast.error(`เลขผู้เสียภาษี ${data.posTaxId} สาขา ${data.branchNo} ไม่มีในระบบหรือถูกปิดการใช้งาน`);
        return;
      }

      const mode = posValidation.invoiceMode || 'tax_only';
      setInvoiceMode(mode);

      if (requestType === 'tourist_refund') {
        if (mode !== 'tourist_only' && mode !== 'both') {
          toast.error(t('validation.storeNotSupportTourist'));
          return;
        }
        navigate('/tourist-vat-refund', { state: { shortInvoiceData: data } });
        return;
      }

      // tax_invoice
      if (mode !== 'tax_only' && mode !== 'both') {
        toast.error(t('validation.storeNotSupportTaxInvoice'));
        return;
      }

      setShortInvoiceData(data);
      setCurrentStep(2);
    } catch (error: any) {
      toast.error(error.message || 'เกิดข้อผิดพลาดในการตรวจสอบ');
    }
  };

  const handleStep2Next = (data: BuyerData) => {
    setBuyerData(data);
    setCurrentStep(3);
  };

  const handleSuccess = () => {
    setIsComplete(true);
  };

  if (isLoadingQr) {
    return <QrLoadingScreen />;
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

      {/* Header: Toggle เลือกกลุ่มใช้งาน */}
      <header className="bg-primary text-primary-foreground py-6 px-4 shadow-md">
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold">{t('home.title')}</h1>
              <p className="text-sm text-primary-foreground/90">{t('home.subtitle')}</p>
            </div>
          </div>
          <ToggleGroup
            type="single"
            value={requestType}
            onValueChange={(v) => v && setRequestType(v as 'tax_invoice' | 'tourist_refund')}
            className="flex rounded-lg border border-primary-foreground/30 bg-primary-foreground/10 p-1"
          >
            <ToggleGroupItem value="tax_invoice" className="flex-1 data-[state=on]:bg-primary-foreground data-[state=on]:text-primary">
              {t('home.toggle.taxInvoice')}
            </ToggleGroupItem>
            <ToggleGroupItem value="tourist_refund" className="flex-1 data-[state=on]:bg-primary-foreground data-[state=on]:text-primary">
              {t('home.toggle.touristRefund')}
            </ToggleGroupItem>
          </ToggleGroup>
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
          <Step2BuyerProfile
            onNext={handleStep2Next}
            onBack={() => setCurrentStep(1)}
            initialData={buyerData}
            shortInvoiceData={shortInvoiceData}
            isFromQr={isFromQr}
          />
        )}
        {currentStep === 3 && shortInvoiceData && buyerData && (
          <Step3Review
            shortInvoice={shortInvoiceData}
            buyer={buyerData}
            onBack={() => setCurrentStep(2)}
            onSuccess={handleSuccess}
            lineContext={lineContext}
          />
        )}
      </main>
    </div>
  );
};

export default Index;
