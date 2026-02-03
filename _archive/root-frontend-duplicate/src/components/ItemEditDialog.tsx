import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { InvoiceItemData } from '@/adapters/types';

// ============================================
// Naming Standard: camelCase for TypeScript
// Uses InvoiceItemData from adapters/types
// ============================================

interface ItemEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InvoiceItemData | null;
  onSave: (data: Partial<InvoiceItemData>) => Promise<void>;
}

export function ItemEditDialog({ open, onOpenChange, item, onSave }: ItemEditDialogProps) {
  const [formData, setFormData] = useState<Partial<InvoiceItemData>>({
    itemSequence: 1,
    itemCode: '',
    itemName: '',
    quantity: 0,
    unitPrice: 0,
    freeQuantity: 0,
    itemDiscount: 0,
    lineTotal: 0,
    hasVat: true
  });

  useEffect(() => {
    if (item) {
      setFormData(item);
    }
  }, [item, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(formData);
  };

  const handleNumberChange = (field: keyof InvoiceItemData, value: string) => {
    const numValue = parseFloat(value) || 0;
    setFormData(prev => ({ ...prev, [field]: numValue }));
  };

  const handleTextChange = (field: keyof InvoiceItemData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleCheckboxChange = (checked: boolean) => {
    setFormData(prev => ({ ...prev, hasVat: checked }));
  };

  if (!item) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>แก้ไขรายการสินค้า</DialogTitle>
            <DialogDescription>
              แก้ไขข้อมูลรายการสินค้าในใบกำกับภาษี
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="itemSequence">ลำดับที่ *</Label>
              <Input
                id="itemSequence"
                type="number"
                step="1"
                value={formData.itemSequence}
                onChange={(e) => handleNumberChange('itemSequence', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="itemCode">รหัสสินค้า</Label>
              <Input
                id="itemCode"
                type="text"
                value={formData.itemCode || ''}
                onChange={(e) => handleTextChange('itemCode', e.target.value)}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="itemName">ชื่อสินค้า *</Label>
              <Input
                id="itemName"
                type="text"
                value={formData.itemName}
                onChange={(e) => handleTextChange('itemName', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">จำนวน *</Label>
              <Input
                id="quantity"
                type="number"
                step="0.01"
                value={formData.quantity}
                onChange={(e) => handleNumberChange('quantity', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unitPrice">ราคาต่อหน่วย (บาท) *</Label>
              <Input
                id="unitPrice"
                type="number"
                step="0.01"
                value={formData.unitPrice}
                onChange={(e) => handleNumberChange('unitPrice', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="freeQuantity">จำนวนของแถม</Label>
              <Input
                id="freeQuantity"
                type="number"
                step="0.01"
                value={formData.freeQuantity}
                onChange={(e) => handleNumberChange('freeQuantity', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="itemDiscount">ส่วนลด (บาท)</Label>
              <Input
                id="itemDiscount"
                type="number"
                step="0.01"
                value={formData.itemDiscount}
                onChange={(e) => handleNumberChange('itemDiscount', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lineTotal">ยอดรวม (บาท) *</Label>
              <Input
                id="lineTotal"
                type="number"
                step="0.01"
                value={formData.lineTotal}
                onChange={(e) => handleNumberChange('lineTotal', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2 flex items-center gap-2">
              <Checkbox
                id="hasVat"
                checked={formData.hasVat}
                onCheckedChange={handleCheckboxChange}
              />
              <Label htmlFor="hasVat" className="cursor-pointer">
                มี VAT
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              ยกเลิก
            </Button>
            <Button type="submit">
              บันทึก
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
