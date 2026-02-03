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

interface Step1Props {
  onNext: (data: ShortInvoiceData) => void;
  initialData?: ShortInvoiceData;
}

export const Step1ShortInvoice = ({ onNext, initialData }: Step1Props) => {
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
        message: "เลขผู้เสียภาษีไม่ถูกต้อง (13 หลัก)",
      });
      return;
    }

    setIsChecking(true);
    
    try {
      // Validate POS Tax ID and Branch Number exists in pos_stores and is active
      let posValidation;
      try {
        posValidation = await posStoreService.validatePosStore(data.posTaxId, data.branchNo);
      } catch (posError: any) {
        console.error('POS validation error:', posError);
        const posErrorMessage = posError?.message || 'ไม่สามารถเชื่อมต่อกับระบบได้ กรุณาลองใหม่อีกครั้ง';
        toast.error(posErrorMessage);
        setIsChecking(false);
        return;
      }

      if (!posValidation.isValid) {
        toast.error(`เลขผู้เสียภาษี ${data.posTaxId} สาขา ${data.branchNo} ไม่มีในระบบหรือถูกปิดการใช้งาน กรุณาติดต่อร้านค้าเพื่อตรวจสอบ`);
        setIsChecking(false);
        return;
      }

      // Use store-specific max_backdate_days setting
      const maxBackdateDays = posValidation.maxBackdateDays ?? 1;
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      const minDate = new Date(today);
      minDate.setDate(minDate.getDate() - maxBackdateDays);
      const minDateStr = minDate.toISOString().split('T')[0];
      
      if (data.invoiceDate < minDateStr || data.invoiceDate > todayStr) {
        const dateMessage = maxBackdateDays === 0 
          ? "วันที่ใบกำกับภาษีต้องเป็นวันนี้เท่านั้น"
          : maxBackdateDays === 1
            ? "วันที่ใบกำกับภาษีต้องเป็นเมื่อวานหรือวันนี้เท่านั้น"
            : `วันที่ใบกำกับภาษีต้องไม่เกิน ${maxBackdateDays} วันย้อนหลังจากวันนี้`;
        setError("invoiceDate", {
          type: "manual",
          message: dateMessage,
        });
        setIsChecking(false);
        return;
      }

      // Check for duplicate invoice
      let exists;
      try {
        exists = await invoiceService.checkInvoiceExists(
          data.shortInvoiceNo,
          data.posTaxId,
          data.branchNo
        );
      } catch (checkError: any) {
        console.error('Check invoice exists error:', checkError);
        const checkErrorMessage = checkError?.message || 'ไม่สามารถตรวจสอบเลขที่ใบกำกับภาษีได้ กรุณาลองใหม่อีกครั้ง';
        toast.error(checkErrorMessage);
        setIsChecking(false);
        return;
      }
      
      if (exists) {
        toast.error("เลขที่ใบกำกับภาษีนี้ (สาขา " + data.branchNo + ") เคยถูกใช้แล้ว");
        setIsChecking(false);
        return;
      }
      
      toast.success("ตรวจสอบเรียบร้อย");
      onNext(data);
    } catch (error: any) {
      console.error('Step 1 validation error:', error);
      const errorMessage = error?.message || error?.toString() || 'เกิดข้อผิดพลาดในการตรวจสอบ กรุณาลองใหม่อีกครั้ง';
      toast.error(errorMessage);
      setIsChecking(false);
    }
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">ข้อมูลใบกำกับภาษีอย่างย่อ</CardTitle>
        <CardDescription>กรุณากรอกข้อมูลจากใบกำกับภาษีอย่างย่อของท่าน</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="shortInvoiceNo">เลขที่ใบกำกับภาษีอย่างย่อ *</Label>
            <Input
              id="shortInvoiceNo"
              {...register("shortInvoiceNo", {
                required: "กรุณากรอกเลขที่ใบกำกับภาษีอย่างย่อ",
              })}
              placeholder="เช่น INV-2024-0001"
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
            <Label htmlFor="invoiceDate">วันที่ออกใบกำกับภาษี *</Label>
            <Input
              id="invoiceDate"
              type="date"
              {...register("invoiceDate", {
                required: "กรุณาเลือกวันที่",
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
            <Label htmlFor="amount">ยอดเงินตามใบกำกับภาษี (บาท) *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              {...register("amount", {
                required: "กรุณากรอกยอดเงิน",
                valueAsNumber: true,
                min: {
                  value: 0.01,
                  message: "ยอดเงินต้องมากกว่า 0"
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
            <Label htmlFor="posTaxId">เลขผู้เสียภาษีของร้าน *</Label>
            <Input
              id="posTaxId"
              {...register("posTaxId", {
                required: "กรุณากรอกเลขผู้เสียภาษี",
                pattern: {
                  value: /^\d{13}$/,
                  message: "กรุณากรอกเลขผู้เสียภาษี 13 หลัก",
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
            <Label htmlFor="branchNo">เลขที่สาขา *</Label>
            <Input
              id="branchNo"
              {...register("branchNo", {
                required: "กรุณากรอกเลขที่สาขา",
                pattern: {
                  value: /^\d{5}$/,
                  message: "กรุณากรอกเลขที่สาขา 5 หลัก (เช่น 00000 สำหรับสำนักงานใหญ่)",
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
            {isChecking ? "กำลังตรวจสอบ..." : "ตรวจสอบและดำเนินการต่อ"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
