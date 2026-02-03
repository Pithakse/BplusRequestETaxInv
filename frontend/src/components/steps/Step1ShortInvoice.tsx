import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShortInvoiceData } from "@/types/invoice";
import { validateTaxId } from "@/lib/validation";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { invoiceService } from "@/services/invoice.service";
import { posStoreService } from "@/services/pos-store.service";
import { useLanguage } from "@/contexts/LanguageContext";

interface Step1Props {
  onNext: (data: ShortInvoiceData) => void;
  initialData?: ShortInvoiceData;
}

export const Step1ShortInvoice = ({ onNext, initialData }: Step1Props) => {
  const { t } = useLanguage();
  const [isChecking, setIsChecking] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<ShortInvoiceData>({
    defaultValues: initialData,
  });

  const onSubmit = async (data: ShortInvoiceData) => {
    // Validate POS Tax ID format first
    if (!validateTaxId(data.posTaxId)) {
      setError("posTaxId", {
        type: "manual",
        message: t('validation.taxId'),
      });
      return;
    }

    setIsChecking(true);
    
    try {
      // Validate POS Tax ID and Branch Number exists in pos_stores and is active
      const posValidation = await posStoreService.validatePosStore(data.posTaxId, data.branchNo);
      if (!posValidation.isValid) {
        toast.error(t('step1.storeNotFound').replace('{posTaxId}', data.posTaxId).replace('{branchNo}', data.branchNo));
        setIsChecking(false);
        return;
      }

      // Note: invoice_mode validation is handled by parent component (Index.tsx or TouristVatRefund.tsx)
      // This component just validates store existence and date

      // Use store-specific max_backdate_days setting
      const maxBackdateDays = posValidation.maxBackdateDays ?? 1;
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      const minDate = new Date(today);
      minDate.setDate(minDate.getDate() - maxBackdateDays);
      const minDateStr = minDate.toISOString().split('T')[0];
      
      if (data.invoiceDate < minDateStr || data.invoiceDate > todayStr) {
        const dateMessage = maxBackdateDays === 0 
          ? t('step1.dateTodayOnly')
          : maxBackdateDays === 1
            ? t('step1.dateYesterdayToday')
            : `${t('step1.dateMaxDays')} ${maxBackdateDays} ${t('step1.daysBack')}`;
        setError("invoiceDate", {
          type: "manual",
          message: dateMessage,
        });
        setIsChecking(false);
        return;
      }

      // Check for duplicate invoice
      const exists = await invoiceService.checkInvoiceExists(
        data.shortInvoiceNo,
        data.posTaxId,
        data.branchNo
      );
      
      if (exists) {
        toast.error(t('step1.duplicateInvoice').replace('{branchNo}', data.branchNo));
        setIsChecking(false);
        return;
      }
      
      toast.success(t('step1.checkOk'));
      onNext(data);
    } catch (error) {
      toast.error(t('step1.checkError'));
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">{t('step1.title')}</CardTitle>
        <CardDescription>{t('step1.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="shortInvoiceNo">{t('step1.shortInvoiceNo')} *</Label>
            <Input
              id="shortInvoiceNo"
              {...register("shortInvoiceNo", {
                required: t('validation.required'),
              })}
              placeholder={t('step1.placeholderShortInvoice')}
              className="h-12"
            />
            {errors.shortInvoiceNo && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.shortInvoiceNo.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="invoiceDate">{t('step1.invoiceDate')} *</Label>
            <Input
              id="invoiceDate"
              type="date"
              {...register("invoiceDate", {
                required: t('validation.required'),
              })}
              className="h-12"
            />
            {errors.invoiceDate && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.invoiceDate.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">{t('step1.amount')} *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              {...register("amount", {
                required: t('validation.required'),
                valueAsNumber: true,
                min: {
                  value: 0.01,
                  message: t('validation.amountMin')
                }
              })}
              placeholder="0.00"
              className="h-12"
            />
            {errors.amount && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.amount.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="posTaxId">{t('step1.posTaxId')} *</Label>
            <Input
              id="posTaxId"
              {...register("posTaxId", {
                required: t('validation.required'),
                pattern: {
                  value: /^\d{13}$/,
                  message: t('validation.taxId'),
                },
              })}
              placeholder="1234567890123"
              maxLength={13}
              className="h-12"
            />
            {errors.posTaxId && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.posTaxId.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="branchNo">{t('step1.branchNo')} *</Label>
            <Input
              id="branchNo"
              {...register("branchNo", {
                required: t('validation.required'),
                pattern: {
                  value: /^\d{5}$/,
                  message: t('validation.branchNumber'),
                },
              })}
              placeholder="00000"
              maxLength={5}
              className="h-12"
            />
            {errors.branchNo && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.branchNo.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full h-12" disabled={isChecking}>
            {isChecking ? t('step1.submitting') : t('step1.submit')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
