import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { InvoiceRequest, ShortInvoiceData, BuyerData } from "@/types/invoice";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { invoiceService } from "@/services/invoice.service";
import { useLanguage } from "@/contexts/LanguageContext";
import { posStoreService } from "@/services/pos-store.service";
import { Link } from "react-router-dom";

interface Step3Props {
  shortInvoice: ShortInvoiceData;
  buyer: BuyerData;
  onBack: () => void;
  onSuccess: () => void;
  lineContext?: { oaId?: string; liffId?: string };
}

export const Step3Review = ({ shortInvoice, buyer, onBack, onSuccess, lineContext }: Step3Props) => {
  const { t } = useLanguage();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pdpaConsent, setPdpaConsent] = useState(false);
  const [storeInfo, setStoreInfo] = useState<{
    storeName: string;
    supportMessage: string;
    phone: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    const loadStoreInfo = async () => {
      try {
        const info = await posStoreService.getPosStoreInfo(shortInvoice.posTaxId, shortInvoice.branchNo);
        setStoreInfo(info);
      } catch (error) {
      }
    };
    loadStoreInfo();
  }, [shortInvoice.posTaxId, shortInvoice.branchNo]);

  const handleConfirm = async () => {
    if (!pdpaConsent) {
      toast.error('กรุณายอมรับข้อกำหนดความเป็นส่วนตัวก่อนดำเนินการ');
      return;
    }

    setIsSubmitting(true);
    
    const request: InvoiceRequest = {
      shortInvoice,
      buyer,
      channel: lineContext?.oaId ? "LINE" : "WEB",
      oaId: lineContext?.oaId,
      liffId: lineContext?.liffId,
    };

    try {
      const requestId = await invoiceService.createInvoiceRequest(request);
      
      toast.success(t('step3.saveSuccess'));
      onSuccess();
    } catch (error: any) {
      toast.error(error.message || t('step3.saveError'));
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl flex items-center gap-2">
          <CheckCircle2 className="w-6 h-6 text-primary" />
          {t('step3.title')}
        </CardTitle>
        <CardDescription>{t('step3.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Short Invoice Info */}
        <div>
          <h3 className="font-semibold text-lg mb-3">{t('step3.shortInvoiceInfo')}</h3>
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('step3.invoiceNo')}</span>
              <span className="font-medium">{shortInvoice.shortInvoiceNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('step3.date')}</span>
              <span className="font-medium">{new Date(shortInvoice.invoiceDate).toLocaleDateString('th-TH')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('step3.amount')}</span>
              <span className="font-medium">{shortInvoice.amount.toLocaleString('th-TH', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })} บาท</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('step3.storeTaxId')}</span>
              <span className="font-medium">{shortInvoice.posTaxId}</span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Buyer Info */}
        <div>
          <h3 className="font-semibold text-lg mb-3">{t('step3.buyerInfo')}</h3>
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('step3.type')}</span>
              <span className="font-medium">{buyer.entityType === "individual" ? t('step3.individual') : t('step3.company')}</span>
            </div>
            
            {buyer.entityType === "individual" ? (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('step3.fullName')}</span>
                  <span className="font-medium">{buyer.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('step3.citizenId')}</span>
                  <span className="font-medium">{buyer.citizenId}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('step3.companyName')}</span>
                  <span className="font-medium">{buyer.companyName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('step3.taxId')}</span>
                  <span className="font-medium">{buyer.companyTaxId}</span>
                </div>
              </>
            )}
            
            <Separator className="my-2" />
            
            <div>
              <span className="text-muted-foreground block mb-1">{t('step3.address')}</span>
              <p className="font-medium">
                {buyer.addressLine}
                {buyer.villageNo && ` หมู่ ${buyer.villageNo}`}
                {buyer.road && ` ถนน${buyer.road}`}
                {` ${buyer.subDistrict} ${buyer.district}`}
                {` ${buyer.province} ${buyer.zipCode}`}
              </p>
            </div>
            
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('step3.phone')}</span>
              <span className="font-medium">{buyer.phone}</span>
            </div>
            
            {buyer.email && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('step3.email')}</span>
                <span className="font-medium">{buyer.email}</span>
              </div>
            )}
          </div>
        </div>

        {storeInfo && (
          <div className="bg-primary/10 border border-primary/20 p-4 rounded-lg">
            <p className="text-sm text-foreground whitespace-pre-line">
              {storeInfo.supportMessage}
            </p>
          </div>
        )}

        <div className="bg-warning/10 border border-warning/20 p-4 rounded-lg">
          <p className="text-sm text-foreground">
            <strong>{t('step3.note')}</strong> {t('step3.noteText')}
          </p>
        </div>

        {/* PDPA Consent Checkbox */}
        <div className="bg-muted/50 border-2 border-primary/30 p-4 rounded-lg">
          <div className="flex items-start space-x-3">
            <Checkbox 
              id="pdpa-consent" 
              checked={pdpaConsent}
              onCheckedChange={(checked) => setPdpaConsent(checked === true)}
              className="mt-1"
            />
            <label 
              htmlFor="pdpa-consent" 
              className="text-sm leading-relaxed cursor-pointer select-none"
            >
              ข้าพเจ้ายอมรับว่าข้อมูลส่วนบุคคลที่ได้กรอกนี้ จะถูกส่งต่อให้ร้านค้าที่ออกใบกำกับภาษีเต็มรูป
              โดยใช้เฉพาะเพื่อวัตถุประสงค์ในการจัดทำใบกำกับภาษีตามกฎหมายเท่านั้น
              <br />
              ข้าพเจ้าได้อ่านและยอมรับ{" "}
              <Link 
                to="/terms-of-service" 
                target="_blank"
                className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
              >
                ข้อกำหนดการใช้งาน
                <ExternalLink className="w-3 h-3" />
              </Link>{" "}
              และ{" "}
              <Link 
                to="/privacy-notice" 
                target="_blank"
                className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
              >
                Privacy Notice
                <ExternalLink className="w-3 h-3" />
              </Link>{" "}
              แล้ว
            </label>
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="flex-1 h-12"
            disabled={isSubmitting}
          >
            {t('step3.backBtn')}
          </Button>
          <Button
            onClick={handleConfirm}
            className="flex-1 h-12"
            disabled={isSubmitting || !pdpaConsent}
          >
            {isSubmitting ? t('step3.savingBtn') : t('step3.confirmBtn')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};