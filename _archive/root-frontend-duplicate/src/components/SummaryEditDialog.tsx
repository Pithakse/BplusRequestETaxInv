import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { InvoiceSummaryData } from '@/adapters/types';

// ============================================
// Naming Standard: camelCase for TypeScript
// Uses InvoiceSummaryData from adapters/types
// ============================================

const formSchema = z.object({
  subtotal: z.coerce.number().min(0, "ยอดรวมต้องมากกว่าหรือเท่ากับ 0"),
  totalDiscount: z.coerce.number().min(0, "ส่วนลดต้องมากกว่าหรือเท่ากับ 0"),
  vatableAmount: z.coerce.number().min(0, "มูลค่ามี VAT ต้องมากกว่าหรือเท่ากับ 0"),
  nonVatableAmount: z.coerce.number().min(0, "มูลค่าไม่มี VAT ต้องมากกว่าหรือเท่ากับ 0"),
  vatAmount: z.coerce.number().min(0, "VAT ต้องมากกว่าหรือเท่ากับ 0"),
  netAmount: z.coerce.number().min(0, "ยอดรวมสุทธิต้องมากกว่าหรือเท่ากับ 0"),
});

interface SummaryEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: InvoiceSummaryData | null;
  onSave: (data: Partial<InvoiceSummaryData>) => Promise<void>;
}

export function SummaryEditDialog({ open, onOpenChange, summary, onSave }: SummaryEditDialogProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      subtotal: 0,
      totalDiscount: 0,
      vatableAmount: 0,
      nonVatableAmount: 0,
      vatAmount: 0,
      netAmount: 0,
    },
  });

  useEffect(() => {
    if (summary && open) {
      form.reset({
        subtotal: summary.subtotal,
        totalDiscount: summary.totalDiscount,
        vatableAmount: summary.vatableAmount,
        nonVatableAmount: summary.nonVatableAmount,
        vatAmount: summary.vatAmount,
        netAmount: summary.netAmount,
      });
    }
  }, [summary, open, form]);

  const handleSubmit = async (values: z.infer<typeof formSchema>) => {
    await onSave(values);
    onOpenChange(false);
  };

  if (!summary) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>แก้ไขสรุปยอดใบกำกับภาษี</DialogTitle>
          <DialogDescription>
            แก้ไขข้อมูลสรุปยอดเงินในใบกำกับภาษี
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="subtotal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ยอดรวมสินค้า (บาท) *</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="totalDiscount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ส่วนลดรวม (บาท)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vatableAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>มูลค่าสินค้ามี VAT (บาท)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="nonVatableAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>มูลค่าสินค้าไม่มี VAT (บาท)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vatAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>VAT 7% (บาท)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="netAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ยอดรวมสุทธิ (บาท) *</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
        </Form>
      </DialogContent>
    </Dialog>
  );
}
