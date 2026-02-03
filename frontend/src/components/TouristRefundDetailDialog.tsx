import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { th } from "date-fns/locale";
import { TouristVatRefund } from "@/types/invoice";
import { useLanguage } from "@/contexts/LanguageContext";

interface TouristRefundDetailDialogProps {
  refund: TouristVatRefund | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "รอดำเนินการ", variant: "secondary" },
  submitted: { label: "ส่งแล้ว", variant: "default" },
  approved: { label: "อนุมัติ", variant: "default" },
  rejected: { label: "ปฏิเสธ", variant: "destructive" },
  cancelled: { label: "ยกเลิก", variant: "outline" },
};

export function TouristRefundDetailDialog({ refund, open, onOpenChange }: TouristRefundDetailDialogProps) {
  const { t } = useLanguage();

  if (!refund) return null;

  const statusInfo = STATUS_MAP[refund.status] || { label: refund.status, variant: "outline" as const };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>รายละเอียด Tourist VAT Refund</span>
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
          </DialogTitle>
          <DialogDescription>
            Invoice: {refund.shortInvoiceNo} | Request Date: {format(new Date(refund.created_at || refund.createdAt), 'd MMM yyyy HH:mm', { locale: th })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Short Invoice Info */}
          <div>
            <h3 className="text-lg font-semibold mb-3">ข้อมูลใบกำกับภาษีอย่างย่อ</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm text-muted-foreground">เลขที่ใบกำกับย่อ:</span>
                <p className="font-medium">{refund.shortInvoiceNo}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">เลขที่ใบกำกับ:</span>
                <p className="font-medium">{refund.invoiceNo}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">วันที่ใบกำกับ:</span>
                <p className="font-medium">{format(new Date(refund.invoiceDate), 'd MMM yyyy', { locale: th })}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">ยอดรวม:</span>
                <p className="font-medium">฿{refund.totalAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Tourist Information */}
          <div>
            <h3 className="text-lg font-semibold mb-3">ข้อมูลนักท่องเที่ยว</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm text-muted-foreground">ชื่อ:</span>
                <p className="font-medium">{refund.tourist?.firstName} {refund.tourist?.lastName}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">ประเทศ:</span>
                <p className="font-medium">{refund.tourist?.country}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">หมายเลข Passport:</span>
                <p className="font-mono">{refund.tourist?.passportNo}</p>
              </div>
              {refund.tourist?.passportExpiryDate && (
                <div>
                  <span className="text-sm text-muted-foreground">วันหมดอายุ Passport:</span>
                  <p className="font-medium">{format(new Date(refund.tourist.passportExpiryDate), 'd MMM yyyy', { locale: th })}</p>
                </div>
              )}
              {refund.tourist?.entryDate && (
                <div>
                  <span className="text-sm text-muted-foreground">วันเข้าไทย:</span>
                  <p className="font-medium">{format(new Date(refund.tourist.entryDate), 'd MMM yyyy', { locale: th })}</p>
                </div>
              )}
              {refund.tourist?.exitDate && (
                <div>
                  <span className="text-sm text-muted-foreground">วันออกไทย:</span>
                  <p className="font-medium">{format(new Date(refund.tourist.exitDate), 'd MMM yyyy', { locale: th })}</p>
                </div>
              )}
              {refund.tourist?.email && (
                <div>
                  <span className="text-sm text-muted-foreground">อีเมล:</span>
                  <p className="font-medium">{refund.tourist.email}</p>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Store Information */}
          {refund.store && (
            <>
              <div>
                <h3 className="text-lg font-semibold mb-3">ข้อมูลร้านค้า</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-muted-foreground">ชื่อร้าน:</span>
                    <p className="font-medium">{refund.store.storeName}</p>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground">เลขผู้เสียภาษี:</span>
                    <p className="font-mono">{refund.store.posTaxId}</p>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground">สาขา:</span>
                    <p className="font-medium">{refund.store.branchName} ({refund.store.branchNumber})</p>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground">โทรศัพท์:</span>
                    <p className="font-medium">{refund.store.phone}</p>
                  </div>
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Items */}
          {refund.items && refund.items.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3">รายการสินค้า</h3>
              <div className="space-y-2">
                {refund.items.map((item, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <span className="text-sm text-muted-foreground">ลำดับ:</span>
                        <p className="font-medium">{item.itemSequence}</p>
                      </div>
                      <div className="col-span-2">
                        <span className="text-sm text-muted-foreground">ชื่อสินค้า:</span>
                        <p className="font-medium">{item.itemName}</p>
                      </div>
                      <div>
                        <span className="text-sm text-muted-foreground">จำนวน:</span>
                        <p className="font-medium">{item.quantity}</p>
                      </div>
                      <div>
                        <span className="text-sm text-muted-foreground">ราคาต่อหน่วย:</span>
                        <p className="font-medium">฿{item.unitPrice.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <span className="text-sm text-muted-foreground">ส่วนลด:</span>
                        <p className="font-medium">฿{(item.discount || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <span className="text-sm text-muted-foreground">ภาษีมูลค่าเพิ่ม:</span>
                        <p className="font-medium">฿{(item.vatAmount || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <span className="text-sm text-muted-foreground">สินค้าฟุ่มเฟือย:</span>
                        <p className="font-medium">{item.luxuryFlag ? "ใช่" : "ไม่ใช่"}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Tracking Information */}
          {(refund.transactionCode || refund.pp10No || refund.rdStatus || refund.errorCode) && (
            <div>
              <h3 className="text-lg font-semibold mb-3">ข้อมูลการติดตาม</h3>
              <div className="grid grid-cols-2 gap-4">
                {refund.transactionCode && (
                  <div>
                    <span className="text-sm text-muted-foreground">Transaction Code:</span>
                    <p className="font-mono">{refund.transactionCode}</p>
                  </div>
                )}
                {refund.pp10No && (
                  <div>
                    <span className="text-sm text-muted-foreground">PP10 No:</span>
                    <p className="font-mono">{refund.pp10No}</p>
                  </div>
                )}
                {refund.rdStatus && (
                  <div>
                    <span className="text-sm text-muted-foreground">สถานะจากกรมสรรพากร:</span>
                    <p className="font-medium">{refund.rdStatus}</p>
                  </div>
                )}
                {refund.errorCode && (
                  <div>
                    <span className="text-sm text-muted-foreground">Error Code:</span>
                    <p className="font-medium text-destructive">{refund.errorCode}</p>
                  </div>
                )}
                {refund.errorMessage && (
                  <div className="col-span-2">
                    <span className="text-sm text-muted-foreground">Error Message:</span>
                    <p className="font-medium text-destructive">{refund.errorMessage}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
