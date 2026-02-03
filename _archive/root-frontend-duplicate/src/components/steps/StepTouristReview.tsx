import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShortInvoiceData, TouristData, TouristVatRefundItem } from "@/types/invoice";
import { CheckCircle } from "lucide-react";

interface StepTouristReviewProps {
  shortInvoice: ShortInvoiceData;
  tourist: TouristData;
  items: TouristVatRefundItem[];
  invoiceNo: string;
  invoiceDate: string;
  totalAmount: number;
  onBack: () => void;
  onSubmit: () => void;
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
}: StepTouristReviewProps) => {
  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">ตรวจสอบข้อมูล</CardTitle>
        <CardDescription>กรุณาตรวจสอบข้อมูลก่อนส่งคำขอ</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Short Invoice Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">ข้อมูลใบกำกับภาษีอย่างย่อ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-muted-foreground">เลขผู้เสียภาษี:</span>
                  <p className="font-medium">{shortInvoice.posTaxId}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">สาขา:</span>
                  <p className="font-medium">{shortInvoice.branchNo}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">เลขที่ใบกำกับภาษี:</span>
                  <p className="font-medium">{shortInvoice.shortInvoiceNo}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">วันที่:</span>
                  <p className="font-medium">{shortInvoice.invoiceDate}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tourist Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">ข้อมูลนักท่องเที่ยว</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-muted-foreground">ชื่อ:</span>
                  <p className="font-medium">{tourist.firstName} {tourist.lastName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">ประเทศ:</span>
                  <p className="font-medium">{tourist.country}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">หมายเลข Passport:</span>
                  <p className="font-medium">{tourist.passportNo}</p>
                </div>
                {tourist.email && (
                  <div>
                    <span className="text-muted-foreground">อีเมล:</span>
                    <p className="font-medium">{tourist.email}</p>
                  </div>
                )}
                {tourist.entryDate && (
                  <div>
                    <span className="text-muted-foreground">วันเข้าไทย:</span>
                    <p className="font-medium">{tourist.entryDate}</p>
                  </div>
                )}
                {tourist.exitDate && (
                  <div>
                    <span className="text-muted-foreground">วันออกไทย:</span>
                    <p className="font-medium">{tourist.exitDate}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Items */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">รายการสินค้า</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {items.map((item, index) => (
                  <div key={index} className="flex justify-between items-center p-2 border-b">
                    <div>
                      <p className="font-medium">{item.itemName}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.quantity} x {item.unitPrice.toFixed(2)} 
                        {item.discount > 0 && ` - ส่วนลด ${item.discount.toFixed(2)}`}
                        {item.vatAmount > 0 && ` + VAT ${item.vatAmount.toFixed(2)}`}
                        {item.luxuryFlag && " (ฟุ่มเฟือย)"}
                      </p>
                    </div>
                    <p className="font-medium">
                      {((item.quantity * item.unitPrice) - item.discount + item.vatAmount).toFixed(2)} บาท
                    </p>
                  </div>
                ))}
                <div className="flex justify-between items-center pt-4 border-t">
                  <span className="text-lg font-semibold">ยอดรวมทั้งสิ้น:</span>
                  <span className="text-xl font-bold">{totalAmount.toFixed(2)} บาท</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between pt-4">
            <Button type="button" variant="outline" onClick={onBack}>
              ย้อนกลับ
            </Button>
            <Button type="button" onClick={onSubmit} className="gap-2">
              <CheckCircle className="h-4 w-4" />
              ส่งคำขอ
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
