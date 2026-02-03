import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TouristVatRefundItem } from "@/types/invoice";
import { AlertCircle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";

interface StepTouristItemsProps {
  onNext: (items: TouristVatRefundItem[], totalAmount: number) => void;
  onBack: () => void;
  initialItems?: TouristVatRefundItem[];
  invoiceNo: string;
  invoiceDate: string;
}

export const StepTouristItems = ({ onNext, onBack, initialItems = [], invoiceNo, invoiceDate }: StepTouristItemsProps) => {
  const [items, setItems] = useState<TouristVatRefundItem[]>(
    initialItems.length > 0 
      ? initialItems 
      : [{ itemSequence: 1, itemName: "", quantity: 0, unitPrice: 0, discount: 0, vatAmount: 0, luxuryFlag: false }]
  );
  const [totalAmount, setTotalAmount] = useState(0);

  useEffect(() => {
    const total = items.reduce((sum, item) => {
      const lineTotal = (item.quantity * item.unitPrice) - item.discount + item.vatAmount;
      return sum + lineTotal;
    }, 0);
    setTotalAmount(total);
  }, [items]);

  const addItem = () => {
    setItems([...items, {
      itemSequence: items.length + 1,
      itemName: "",
      quantity: 0,
      unitPrice: 0,
      discount: 0,
      vatAmount: 0,
      luxuryFlag: false
    }]);
  };

  const removeItem = (index: number) => {
    if (items.length === 1) {
      toast.error("ต้องมีรายการสินค้าอย่างน้อย 1 รายการ");
      return;
    }
    const newItems = items.filter((_, i) => i !== index).map((item, i) => ({
      ...item,
      itemSequence: i + 1
    }));
    setItems(newItems);
  };

  const updateItem = (index: number, field: keyof TouristVatRefundItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleSubmit = () => {
    // Validate items
    const hasEmptyItem = items.some(item => !item.itemName || item.quantity <= 0 || item.unitPrice <= 0);
    if (hasEmptyItem) {
      toast.error("กรุณากรอกรายการสินค้าให้ครบถ้วน");
      return;
    }

    if (totalAmount <= 0) {
      toast.error("ยอดรวมต้องมากกว่า 0");
      return;
    }

    onNext(items, totalAmount);
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">รายการสินค้า</CardTitle>
        <CardDescription>
          เลขที่ใบกำกับภาษี: {invoiceNo} | วันที่: {invoiceDate}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {items.map((item, index) => (
            <Card key={index} className="p-4">
              <div className="grid grid-cols-12 gap-4 items-end">
                <div className="col-span-12 md:col-span-4">
                  <Label>ชื่อสินค้า <span className="text-red-500">*</span></Label>
                  <Input
                    value={item.itemName}
                    onChange={(e) => updateItem(index, "itemName", e.target.value)}
                    placeholder="ชื่อสินค้า"
                  />
                </div>
                <div className="col-span-6 md:col-span-2">
                  <Label>จำนวน <span className="text-red-500">*</span></Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, "quantity", parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="col-span-6 md:col-span-2">
                  <Label>ราคาต่อหน่วย <span className="text-red-500">*</span></Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) => updateItem(index, "unitPrice", parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="col-span-6 md:col-span-2">
                  <Label>ส่วนลด</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={item.discount}
                    onChange={(e) => updateItem(index, "discount", parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="col-span-6 md:col-span-2">
                  <Label>VAT</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={item.vatAmount}
                    onChange={(e) => updateItem(index, "vatAmount", parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="col-span-12 md:col-span-2 flex items-center gap-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`luxury-${index}`}
                      checked={item.luxuryFlag}
                      onCheckedChange={(checked) => updateItem(index, "luxuryFlag", checked)}
                    />
                    <Label htmlFor={`luxury-${index}`} className="text-sm">ฟุ่มเฟือย</Label>
                  </div>
                  {items.length > 1 && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => removeItem(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="mt-2 text-sm text-muted-foreground">
                ยอดรวมรายการ: {((item.quantity * item.unitPrice) - item.discount + item.vatAmount).toFixed(2)} บาท
              </div>
            </Card>
          ))}

          <Button type="button" variant="outline" onClick={addItem} className="w-full">
            <Plus className="mr-2 h-4 w-4" />
            เพิ่มรายการสินค้า
          </Button>

          <Card className="p-4 bg-muted">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold">ยอดรวมทั้งสิ้น:</span>
              <span className="text-2xl font-bold">{totalAmount.toFixed(2)} บาท</span>
            </div>
          </Card>

          <div className="flex justify-between pt-4">
            <Button type="button" variant="outline" onClick={onBack}>
              ย้อนกลับ
            </Button>
            <Button type="button" onClick={handleSubmit}>
              ถัดไป
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
