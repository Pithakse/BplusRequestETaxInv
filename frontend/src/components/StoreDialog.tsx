import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { PosStoreData } from '@/adapters/types';

// ============================================
// Naming Standard: camelCase for TypeScript
// Uses PosStoreData from adapters/types
// ============================================

interface StoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  store: PosStoreData | null;
  onSave: (data: Partial<PosStoreData>) => Promise<void>;
  isAdmin: boolean;
}

export function StoreDialog({ open, onOpenChange, store, onSave, isAdmin }: StoreDialogProps) {
  const [formData, setFormData] = useState<Partial<PosStoreData>>({
    posTaxId: '',
    storeName: '',
    branchName: 'สำนักงานใหญ่',
    branchNumber: '00000',
    addressLine: '',
    villageNo: '',
    road: '',
    subDistrict: '',
    district: '',
    province: '',
    zipCode: '',
    phone: '',
    email: '',
    supportMessage: 'กรณีที่ไม่ได้รับเอกสารใน 24 ชั่วโมง กรุณาติดต่อฝ่ายลูกค้าสัมพันธ์',
    invoiceType: 'full_tax_invoice',
    invoiceMode: 'tax_only',
    logoUrl: '',
    termsAndConditions: '',
    warrantyPolicy: '',
    isActive: true,
    maxBackdateDays: 1
  });

  useEffect(() => {
    if (store) {
      setFormData(store);
    } else {
      setFormData({
        posTaxId: '',
        storeName: '',
        branchName: 'สำนักงานใหญ่',
        branchNumber: '00000',
        addressLine: '',
        villageNo: '',
        road: '',
        subDistrict: '',
        district: '',
        province: '',
        zipCode: '',
        phone: '',
        email: '',
        supportMessage: 'กรณีที่ไม่ได้รับเอกสารใน 24 ชั่วโมง กรุณาติดต่อฝ่ายลูกค้าสัมพันธ์',
        invoiceType: 'full_tax_invoice',
        invoiceMode: 'tax_only',
        logoUrl: '',
        termsAndConditions: '',
        warrantyPolicy: '',
        isActive: true,
        maxBackdateDays: 1
      });
    }
  }, [store, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(formData);
  };

  const handleChange = (field: keyof PosStoreData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{store ? 'แก้ไขข้อมูลร้านค้า' : 'เพิ่มร้านค้าใหม่'}</DialogTitle>
            <DialogDescription>
              {isAdmin ? 'กรอกข้อมูลร้านค้าให้ครบถ้วน' : 'แก้ไขข้อมูลร้านค้าที่คุณดูแล'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="posTaxId">เลขผู้เสียภาษี *</Label>
              <Input
                id="posTaxId"
                value={formData.posTaxId}
                onChange={(e) => handleChange('posTaxId', e.target.value)}
                disabled={!!store}
                required
                maxLength={13}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="storeName">ชื่อร้าน *</Label>
              <Input
                id="storeName"
                value={formData.storeName}
                onChange={(e) => handleChange('storeName', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="branchName">ชื่อสาขา *</Label>
              <Input
                id="branchName"
                value={formData.branchName}
                onChange={(e) => handleChange('branchName', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="branchNumber">รหัสสาขา *</Label>
              <Input
                id="branchNumber"
                value={formData.branchNumber}
                onChange={(e) => handleChange('branchNumber', e.target.value)}
                required
                maxLength={5}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="invoiceType">ประเภทใบกำกับภาษี *</Label>
              <Select
                value={formData.invoiceType}
                onValueChange={(value) => handleChange('invoiceType', value)}
              >
                <SelectTrigger id="invoiceType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_tax_invoice">ใบกำกับภาษีเต็มรูปแบบ</SelectItem>
                  <SelectItem value="e_tax_invoice">ใบกำกับภาษีอิเล็กทรอนิกส์</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="invoiceMode">โหมดการใช้งานร้าน *</Label>
              <Select
                value={formData.invoiceMode || 'tax_only'}
                onValueChange={(value) => handleChange('invoiceMode', value as any)}
              >
                <SelectTrigger id="invoiceMode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tax_only">ออกใบกำกับภาษีเท่านั้น</SelectItem>
                  <SelectItem value="tourist_only">เฉพาะ e-VAT Refund for Tourist</SelectItem>
                  <SelectItem value="both">รองรับทั้งใบกำกับภาษีและ e-VRT</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxBackdateDays">จำนวนวันย้อนหลังที่อนุญาต *</Label>
              <Input
                id="maxBackdateDays"
                type="number"
                min={0}
                max={365}
                value={formData.maxBackdateDays ?? 1}
                onChange={(e) => setFormData(prev => ({ ...prev, maxBackdateDays: parseInt(e.target.value) || 0 }))}
                required
              />
              <p className="text-xs text-muted-foreground">
                0 = วันนี้เท่านั้น, 1 = เมื่อวานหรือวันนี้, 7 = ย้อนหลังได้ 7 วัน
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">เบอร์โทร *</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="email">อีเมล *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="addressLine">ที่อยู่ *</Label>
              <Input
                id="addressLine"
                value={formData.addressLine}
                onChange={(e) => handleChange('addressLine', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="villageNo">หมู่ที่</Label>
              <Input
                id="villageNo"
                value={formData.villageNo || ''}
                onChange={(e) => handleChange('villageNo', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="road">ถนน</Label>
              <Input
                id="road"
                value={formData.road || ''}
                onChange={(e) => handleChange('road', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subDistrict">ตำบล/แขวง *</Label>
              <Input
                id="subDistrict"
                value={formData.subDistrict}
                onChange={(e) => handleChange('subDistrict', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="district">อำเภอ/เขต *</Label>
              <Input
                id="district"
                value={formData.district}
                onChange={(e) => handleChange('district', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="province">จังหวัด *</Label>
              <Input
                id="province"
                value={formData.province}
                onChange={(e) => handleChange('province', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="zipCode">รหัสไปรษณีย์ *</Label>
              <Input
                id="zipCode"
                value={formData.zipCode}
                onChange={(e) => handleChange('zipCode', e.target.value)}
                required
                maxLength={5}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="logoUrl">URL โลโก้</Label>
              <Input
                id="logoUrl"
                value={formData.logoUrl || ''}
                onChange={(e) => handleChange('logoUrl', e.target.value)}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="supportMessage">ข้อความสนับสนุน *</Label>
              <Textarea
                id="supportMessage"
                value={formData.supportMessage}
                onChange={(e) => handleChange('supportMessage', e.target.value)}
                required
                rows={2}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="termsAndConditions">เงื่อนไขและข้อตกลง</Label>
              <Textarea
                id="termsAndConditions"
                value={formData.termsAndConditions || ''}
                onChange={(e) => handleChange('termsAndConditions', e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="warrantyPolicy">นโยบายการรับประกัน</Label>
              <Textarea
                id="warrantyPolicy"
                value={formData.warrantyPolicy || ''}
                onChange={(e) => handleChange('warrantyPolicy', e.target.value)}
                rows={3}
              />
            </div>

            {isAdmin ? (
              <div className="space-y-2 col-span-2 flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-1">
                  <Label htmlFor="isActive" className="text-base font-semibold">
                    สถานะการใช้งาน
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {formData.isActive ? 'ร้านค้าสามารถใช้งานระบบได้' : 'ปิดการใช้งานร้านค้านี้'}
                  </p>
                </div>
                <Switch
                  id="isActive"
                  checked={formData.isActive ?? true}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                />
              </div>
            ) : (
              <div className="space-y-2 col-span-2 p-4 border rounded-lg bg-muted/50">
                <Label className="text-base font-semibold">สถานะการใช้งาน</Label>
                <p className="text-sm">
                  {formData.isActive ? '✅ ร้านค้าสามารถใช้งานระบบได้' : '❌ ร้านค้าถูกปิดการใช้งาน'}
                </p>
              </div>
            )}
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
