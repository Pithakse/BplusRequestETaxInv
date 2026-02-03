import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShortInvoiceData, TouristData, TouristVatRefundItem } from "@/types/invoice";
import { CheckCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface StepTouristReviewProps {
  shortInvoice: ShortInvoiceData;
  tourist: TouristData;
  items: TouristVatRefundItem[];
  invoiceNo: string;
  invoiceDate: string;
  totalAmount: number;
  onBack: () => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
  lineContext?: { oaId?: string; liffId?: string };
}

export const StepTouristReview = ({
  shortInvoice,
  tourist,
  items,
  invoiceNo,
  invoiceDate,
  totalAmount,
  onBack,
  onSubmit,
  isSubmitting = false,
}: StepTouristReviewProps) => {
  const { t } = useLanguage();
  const bahtLabel = t('tourist.review.baht') || 'บาท';
  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">{t('tourist.review.title')}</CardTitle>
        <CardDescription>{t('tourist.review.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Short Invoice Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t('tourist.review.shortInvoiceTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-muted-foreground">{t('tourist.review.taxId')}:</span>
                  <p className="font-medium">{shortInvoice.posTaxId}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('tourist.review.branch')}:</span>
                  <p className="font-medium">{shortInvoice.branchNo}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('tourist.review.invoiceNo')}:</span>
                  <p className="font-medium">{shortInvoice.shortInvoiceNo}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('tourist.review.date')}:</span>
                  <p className="font-medium">{shortInvoice.invoiceDate}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tourist Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t('tourist.review.touristTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-muted-foreground">{t('tourist.review.name')}:</span>
                  <p className="font-medium">{tourist.firstName} {tourist.lastName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('tourist.review.country')}:</span>
                  <p className="font-medium">{tourist.country}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('tourist.review.passport')}:</span>
                  <p className="font-medium">{tourist.passportNo}</p>
                </div>
                {tourist.email && (
                  <div>
                    <span className="text-muted-foreground">{t('tourist.review.email')}:</span>
                    <p className="font-medium">{tourist.email}</p>
                  </div>
                )}
                {tourist.entryDate && (
                  <div>
                    <span className="text-muted-foreground">{t('tourist.review.entryDate')}:</span>
                    <p className="font-medium">{tourist.entryDate}</p>
                  </div>
                )}
                {tourist.exitDate && (
                  <div>
                    <span className="text-muted-foreground">{t('tourist.review.exitDate')}:</span>
                    <p className="font-medium">{tourist.exitDate}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Items */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t('tourist.review.itemsTitle')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {items.map((item, index) => (
                  <div key={index} className="flex justify-between items-center p-2 border-b">
                    <div>
                      <p className="font-medium">{item.itemName}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.quantity} x {item.unitPrice.toFixed(2)}
                        {item.discount > 0 && ` - ${t('tourist.review.discount')} ${item.discount.toFixed(2)}`}
                        {item.vatAmount > 0 && ` + ${t('tourist.review.vat')} ${item.vatAmount.toFixed(2)}`}
                        {item.luxuryFlag && ` (${t('tourist.review.luxury')})`}
                      </p>
                    </div>
                    <p className="font-medium">
                      {((item.quantity * item.unitPrice) - item.discount + item.vatAmount).toFixed(2)} {bahtLabel}
                    </p>
                  </div>
                ))}
                <div className="flex justify-between items-center pt-4 border-t">
                  <span className="text-lg font-semibold">{t('tourist.review.total')}:</span>
                  <span className="text-xl font-bold">{totalAmount.toFixed(2)} {bahtLabel}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between pt-4">
            <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
              {t('tourist.review.back')}
            </Button>
            <Button type="button" onClick={onSubmit} className="gap-2" disabled={isSubmitting}>
              <CheckCircle className="h-4 w-4" />
              {isSubmitting ? t('tourist.review.submitting') : t('tourist.review.submit')}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
