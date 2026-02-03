import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { adminService } from '@/services/admin.service';
import { useToast } from '@/hooks/use-toast';
import { Loader2, FileText } from 'lucide-react';
import { PosStoreData } from '@/adapters/types';

// ============================================
// Naming Standard: camelCase for TypeScript
// ============================================

interface InvoiceReportCardProps {
  userRole: 'admin' | 'store_owner' | null;
  userId?: string;
  stores: PosStoreData[];
}

interface MonthlyReport {
  posTaxId: string;
  storeName: string;
  totalCount: number;
  totalAmount: number;
}

export const InvoiceReportCard = ({ userRole, userId, stores }: InvoiceReportCardProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [reports, setReports] = useState<MonthlyReport[]>([]);

  useEffect(() => {
    if (userRole === 'store_owner' && stores.length > 0) {
      setSelectedStore(stores[0].posTaxId);
    }
  }, [userRole, stores]);

  useEffect(() => {
    fetchReports();
  }, [selectedMonth, selectedStore]);

  const fetchReports = async () => {
    if (!selectedMonth) return;

    setLoading(true);
    try {
      const [year, month] = selectedMonth.split('-');
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0);

      const { requests, error } = await adminService.getInvoiceRequests(
        userRole === 'admin' && selectedStore === 'all' ? undefined : selectedStore
      );

      if (error) throw error;

      // Filter by month
      const filteredRequests = requests.filter((req: any) => {
        const invoiceDate = new Date(req.invoiceDate || req.invoice_date);
        return invoiceDate >= startDate && invoiceDate <= endDate;
      });

      // Group by store and branch
      const storeMap = new Map<string, { count: number; amount: number; name: string; branchNo: string; branchName: string }>();
      
      filteredRequests.forEach((req: any) => {
        const key = `${req.posTaxId || req.pos_tax_id}-${req.branchNo || req.branch_no}`;
        const storeName = req.posStores?.storeName || req.pos_stores?.store_name || 'ไม่ระบุ';
        const branchNo = req.branchNo || req.branch_no || '00000';
        const branchName = req.posStores?.branchName || req.pos_stores?.branch_name || 'สำนักงานใหญ่';
        
        if (!storeMap.has(key)) {
          storeMap.set(key, { count: 0, amount: 0, name: storeName, branchNo, branchName });
        }
        
        const current = storeMap.get(key)!;
        current.count += 1;
        current.amount += req.amount || 0;
      });

      // Convert to array with camelCase
      const reportData: MonthlyReport[] = Array.from(storeMap.entries()).map(([key, data]) => {
        const [posTaxId] = key.split('-');
        return {
          posTaxId,
          storeName: `${data.name} (สาขา ${data.branchNo} - ${data.branchName})`,
          totalCount: data.count,
          totalAmount: data.amount
        };
      });

      setReports(reportData);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  const generateMonthOptions = () => {
    const options = [];
    const now = new Date();
    
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = date.toLocaleDateString('th-TH', { year: 'numeric', month: 'long' });
      options.push({ value, label });
    }
    
    return options;
  };

  const totalCount = reports.reduce((sum, r) => sum + r.totalCount, 0);
  const totalAmount = reports.reduce((sum, r) => sum + r.totalAmount, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              รายงานสรุปใบกำกับภาษีรายเดือน
            </CardTitle>
            <CardDescription>
              สรุปจำนวนและยอดรวมของใบกำกับภาษีแต่ละร้าน
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Filters */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">เลือกเดือน</label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {generateMonthOptions().map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {userRole === 'admin' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">เลือกร้านค้า</label>
                <Select value={selectedStore} onValueChange={setSelectedStore}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">ทุกร้านค้า</SelectItem>
                    {stores.map((store) => (
                      <SelectItem key={store.id} value={store.posTaxId}>
                        {store.storeName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
            <div>
              <p className="text-sm text-muted-foreground">จำนวนใบกำกับทั้งหมด</p>
              <p className="text-2xl font-bold">{totalCount.toLocaleString('th-TH')}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">ยอดรวมทั้งหมด</p>
              <p className="text-2xl font-bold">
                ฿{totalAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : reports.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              ไม่พบข้อมูลในเดือนที่เลือก
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>เลขผู้เสียภาษี</TableHead>
                    <TableHead>ชื่อร้าน</TableHead>
                    <TableHead className="text-right">จำนวนใบกำกับ</TableHead>
                    <TableHead className="text-right">ยอดรวม</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.posTaxId}>
                      <TableCell className="font-mono">{report.posTaxId}</TableCell>
                      <TableCell>{report.storeName}</TableCell>
                      <TableCell className="text-right font-medium">
                        {report.totalCount.toLocaleString('th-TH')}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        ฿{report.totalAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
