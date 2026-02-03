import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { authService, type AuthConfig } from '@/services/auth.service';
import {
  getNotifySettings,
  updateNotifySettings,
  changePassword,
  NOTIFY_EVENT_OPTIONS,
  type NotifySettings
} from '@/services/profile.service';
import { useNavigate } from 'react-router-dom';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  SidebarProvider,
  Sidebar,
  SidebarInset,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { LogOut, Loader2, Eye, Download, Edit, Plus, Store, Users, FileDown, BarChart3, AlertCircle, Bell, Trash2, Mail, Settings, KeyRound, LayoutDashboard, FileText, Plane, ClipboardEdit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { StoreDialog } from '@/components/StoreDialog';
import { ItemEditDialog } from '@/components/ItemEditDialog';
import { SummaryEditDialog } from '@/components/SummaryEditDialog';
import { InvoiceReportCard } from '@/components/InvoiceReportCard';
import InvoiceDashboard from '@/components/InvoiceDashboard';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { formatBuyerAddress, formatStoreAddress, FormattedInvoiceRequest } from '@/lib/invoice-helpers';
import { exportInvoiceRequestsToCSV, exportTouristVatRefundsToCSV } from '@/lib/export-utils';
import { InvoiceItemData, InvoiceSummaryData } from '@/adapters/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { TouristRefundDetailDialog } from '@/components/TouristRefundDetailDialog';
import { TouristVatRefund } from '@/types/invoice';

// ============================================
// Naming Standard v1.0: camelCase for TypeScript
// ============================================
interface InvoiceRequest {
  id: string;
  shortInvoiceNo: string;
  invoiceDate: string;
  posTaxId: string;
  status: string;
  createdAt: string;
  amount: number;
  buyer: {
    entityType: string;
    fullName?: string;
    companyName?: string;
    companyTaxId?: string;
    phone: string;
    email: string;
    addressLine: string;
    subDistrict: string;
    district: string;
    province: string;
    zipCode: string;
  } | null;
  invoiceItems: Array<{
    id: string;
    itemSequence: number;
    itemCode: string;
    itemName: string;
    quantity: number;
    unitPrice: number;
    freeQuantity: number;
    itemDiscount: number;
    lineTotal: number;
    hasVat: boolean;
  }>;
  invoiceSummaries: {
    subtotal: number;
    totalDiscount: number;
    vatableAmount: number;
    nonVatableAmount: number;
    vatAmount: number;
    netAmount: number;
  } | null;
  posStores: {
    storeName: string;
    posTaxId: string;
    branchName: string;
    branchNumber: string;
    addressLine: string;
    subDistrict: string;
    district: string;
    province: string;
    zipCode: string;
    phone: string;
    email: string;
    supportMessage: string;
    logoUrl?: string;
    termsAndConditions?: string;
    warrantyPolicy?: string;
    invoiceType: string;
    villageNo?: string;
    road?: string;
  } | null;
}

interface UserWithRole {
  id: string;
  email: string;
  fullName: string | null;
  emailVerified?: boolean;
  isApproved?: boolean;
  roles: Array<{ role: string; posTaxId: string | null }>;
}

// Use PosStoreData from adapters/types - import at top
type PosStore = import('@/adapters/types').PosStoreData;

// ============================================
// Mapping Functions: snake_case (DB) → camelCase (TypeScript)
// Per Naming Standard v1.0
// ============================================

// Map invoice item to camelCase (supports both snake_case and camelCase input)
const mapInvoiceItemToCamelCase = (item: {
  id: string;
  invoiceId?: string;
  invoice_id?: string;
  itemSequence?: number;
  item_sequence?: number;
  itemCode?: string | null;
  item_code?: string | null;
  itemName?: string;
  item_name?: string;
  quantity: number;
  unitPrice?: number;
  unit_price?: number;
  freeQuantity?: number;
  free_quantity?: number;
  itemDiscount?: number;
  item_discount?: number;
  lineTotal?: number;
  line_total?: number;
  hasVat?: boolean;
  has_vat?: boolean;
}): InvoiceItemData => ({
  id: item.id,
  invoiceId: item.invoiceId || item.invoice_id || '',
  itemSequence: item.itemSequence ?? item.item_sequence ?? 0,
  itemCode: item.itemCode ?? item.item_code ?? null,
  itemName: item.itemName || item.item_name || '',
  quantity: item.quantity,
  unitPrice: item.unitPrice ?? item.unit_price ?? 0,
  freeQuantity: item.freeQuantity ?? item.free_quantity ?? 0,
  itemDiscount: item.itemDiscount ?? item.item_discount ?? 0,
  lineTotal: item.lineTotal ?? item.line_total ?? 0,
  hasVat: item.hasVat ?? item.has_vat ?? false
});

// Map invoice summary to camelCase (supports both snake_case and camelCase input)
const mapInvoiceSummaryToCamelCase = (summary: {
  id?: string;
  invoiceId?: string;
  invoice_id?: string;
  subtotal: number;
  totalDiscount?: number;
  total_discount?: number;
  vatableAmount?: number;
  vatable_amount?: number;
  nonVatableAmount?: number;
  non_vatable_amount?: number;
  vatAmount?: number;
  vat_amount?: number;
  netAmount?: number;
  net_amount?: number;
}): InvoiceSummaryData => ({
  id: summary.id || '',
  invoiceId: summary.invoiceId || summary.invoice_id || '',
  subtotal: summary.subtotal,
  totalDiscount: summary.totalDiscount ?? summary.total_discount ?? 0,
  vatableAmount: summary.vatableAmount ?? summary.vatable_amount ?? 0,
  nonVatableAmount: summary.nonVatableAmount ?? summary.non_vatable_amount ?? 0,
  vatAmount: summary.vatAmount ?? summary.vat_amount ?? 0,
  netAmount: summary.netAmount ?? summary.net_amount ?? 0
});

// Menu items with role-based visibility: admin | store_owner
type AdminRole = 'admin' | 'store_owner';
const ADMIN_MENU_ITEMS: Array<{
  id: string;
  labelKey: string;
  icon: React.ElementType;
  roles: AdminRole[];
}> = [
  { id: 'dashboard', labelKey: 'admin.tab.dashboard', icon: LayoutDashboard, roles: ['admin', 'store_owner'] },
  { id: 'users', labelKey: 'admin.tab.users', icon: Users, roles: ['admin'] },
  { id: 'stores', labelKey: 'admin.tab.stores', icon: Store, roles: ['admin', 'store_owner'] },
  { id: 'invoices', labelKey: 'admin.tab.invoices', icon: FileText, roles: ['admin', 'store_owner'] },
  { id: 'tourist-refunds', labelKey: 'admin.tab.tourist', icon: Plane, roles: ['admin', 'store_owner'] },
  { id: 'reports', labelKey: 'admin.tab.reports', icon: BarChart3, roles: ['admin', 'store_owner'] },
  { id: 'edit-data', labelKey: 'admin.tab.editData', icon: ClipboardEdit, roles: ['admin', 'store_owner'] },
  { id: 'notify', labelKey: 'admin.tab.notify', icon: Bell, roles: ['admin', 'store_owner'] },
  { id: 'test-settings', labelKey: 'admin.tab.testSettings', icon: Settings, roles: ['admin'] },
];

const Admin = () => {
  const { user, signOut, linkLine } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<InvoiceRequest[]>([]);
  const [touristRefunds, setTouristRefunds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<'admin' | 'store_owner' | null>(null);
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [stores, setStores] = useState<PosStore[]>([]);
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [editingStore, setEditingStore] = useState<PosStore | null>(null);
  const [isStoreDialogOpen, setIsStoreDialogOpen] = useState(false);
  const [isUserRoleDialogOpen, setIsUserRoleDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithRole | null>(null);
  const [newRole, setNewRole] = useState<string>('');
  const [newRoleStore, setNewRoleStore] = useState<string>('');
  const [filterInvoiceNo, setFilterInvoiceNo] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');
  const [filterRequesterName, setFilterRequesterName] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCreatedDateFrom, setFilterCreatedDateFrom] = useState<string>('');
  const [filterCreatedDateTo, setFilterCreatedDateTo] = useState<string>('');
  const [sortField, setSortField] = useState<'shortInvoiceNo' | 'invoiceDate' | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [editingItem, setEditingItem] = useState<InvoiceItemData | null>(null);
  const [isItemDialogOpen, setIsItemDialogOpen] = useState(false);
  const [editingSummary, setEditingSummary] = useState<InvoiceSummaryData | null>(null);
  const [isSummaryDialogOpen, setIsSummaryDialogOpen] = useState(false);
  const [selectedInvoiceForEdit, setSelectedInvoiceForEdit] = useState<InvoiceRequest | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedTouristRefund, setSelectedTouristRefund] = useState<TouristVatRefund | null>(null);
  const [isTouristRefundDialogOpen, setIsTouristRefundDialogOpen] = useState(false);
  const [testSettingsResult, setTestSettingsResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [testSettingsLoading, setTestSettingsLoading] = useState(false);
  const [isChangePasswordDialogOpen, setIsChangePasswordDialogOpen] = useState(false);
  const [changePasswordCurrent, setChangePasswordCurrent] = useState('');
  const [changePasswordNew, setChangePasswordNew] = useState('');
  const [changePasswordConfirm, setChangePasswordConfirm] = useState('');
  const [changePasswordSaving, setChangePasswordSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  useEffect(() => {
    fetchUserRole();
  }, [user]);

  useEffect(() => {
    if (userRole) {
      fetchStores();
      if (userRole === 'admin') {
        fetchUsers();
      }
    }
  }, [userRole]);

  useEffect(() => {
    if (selectedStore) {
      fetchRequests();
      fetchTouristRefunds();
    }
  }, [selectedStore, filterInvoiceNo, filterDateFrom, filterDateTo, filterRequesterName, filterStatus, filterCreatedDateFrom, filterCreatedDateTo, sortField, sortDirection]);

  // Ensure activeTab is valid for current role
  useEffect(() => {
    if (!userRole) return;
    const allowed = ADMIN_MENU_ITEMS.filter((item) => item.roles.includes(userRole)).map((item) => item.id);
    if (activeTab && !allowed.includes(activeTab)) {
      setActiveTab(allowed[0] || 'dashboard');
    }
  }, [userRole, activeTab]);

  const fetchTouristRefunds = async () => {
    try {
      const { refunds, error } = await adminService.getTouristVatRefunds(selectedStore);
      if (error) throw error;
      setTouristRefunds(refunds);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    }
  };

  const fetchUserRole = async () => {
    if (!user) return;
    
    try {
      const { role, error } = await adminService.getUserRole(user.id);
      if (error) throw error;
      setUserRole(role);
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

  const fetchUsers = async () => {
    try {
      const { users: usersWithRoles, error } = await adminService.getUsersWithRoles();
      if (error) throw error;
      setUsers(usersWithRoles);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    }
  };

  const fetchStores = async () => {
    try {
      const { stores: storesList, error } = await adminService.getPosStores(userRole, user?.id);
      if (error) throw error;
      setStores(storesList);
      
      if (storesList.length > 0) {
        setSelectedStore(userRole === 'admin' ? 'all' : storesList[0].posTaxId);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    }
  };

  const fetchRequests = async () => {
    try {
      const { requests: invoiceRequests, error } = await adminService.getInvoiceRequests(selectedStore);
      if (error) throw error;

      let formattedData = invoiceRequests as unknown as InvoiceRequest[];

      // Apply filters - Invoice No
      if (filterInvoiceNo) {
        formattedData = formattedData?.filter(item => 
          item.shortInvoiceNo.toLowerCase().includes(filterInvoiceNo.toLowerCase())
        );
      }

      // Apply filters - Invoice Date Range
      if (filterDateFrom) {
        formattedData = formattedData?.filter(item => 
          new Date(item.invoiceDate) >= new Date(filterDateFrom)
        );
      }

      if (filterDateTo) {
        formattedData = formattedData?.filter(item => 
          new Date(item.invoiceDate) <= new Date(filterDateTo)
        );
      }

      // Apply filters - Requester Name
      if (filterRequesterName) {
        formattedData = formattedData?.filter(item => 
          item.buyer?.fullName?.toLowerCase().includes(filterRequesterName.toLowerCase()) ||
          item.buyer?.companyName?.toLowerCase().includes(filterRequesterName.toLowerCase())
        );
      }

      // Apply filters - Status
      if (filterStatus !== 'all') {
        formattedData = formattedData?.filter(item => item.status === filterStatus);
      }

      // Apply filters - Created Date Range
      if (filterCreatedDateFrom) {
        formattedData = formattedData?.filter(item => 
          new Date(item.createdAt) >= new Date(filterCreatedDateFrom)
        );
      }

      if (filterCreatedDateTo) {
        formattedData = formattedData?.filter(item => 
          new Date(item.createdAt) <= new Date(filterCreatedDateTo + 'T23:59:59')
        );
      }

      // Apply sorting
      if (sortField && formattedData) {
        formattedData = [...formattedData].sort((a, b) => {
          let aValue = sortField === 'shortInvoiceNo' ? a.shortInvoiceNo : a.invoiceDate;
          let bValue = sortField === 'shortInvoiceNo' ? b.shortInvoiceNo : b.invoiceDate;
          
          if (sortDirection === 'asc') {
            return aValue > bValue ? 1 : -1;
          } else {
            return aValue < bValue ? 1 : -1;
          }
        });
      }
      
      setRequests(formattedData || []);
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

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      pending: "secondary",
      completed: "default",
      failed: "destructive"
    };

    const labels: Record<string, string> = {
      pending: "รอดำเนินการ",
      completed: "เสร็จสิ้น",
      failed: "ล้มเหลว"
    };

    return (
      <Badge variant={variants[status] || "default"}>
        {labels[status] || status}
      </Badge>
    );
  };

  const handleViewInvoice = (request: InvoiceRequest) => {
    if (!request.posStores || !request.buyer || !request.invoiceSummaries) {
      toast({
        variant: "destructive",
        title: "ข้อมูลไม่ครบถ้วน",
        description: "ไม่สามารถแสดงใบกำกับภาษีได้"
      });
      return;
    }

    // Map to PDF component format (camelCase)
    const invoiceData = {
      invoice: {
        short_invoice_no: request.shortInvoiceNo,
        invoice_date: request.invoiceDate,
        amount: request.amount
      },
      store: {
        id: request.posStores.posTaxId,
        storeName: request.posStores.storeName,
        posTaxId: request.posStores.posTaxId,
        invoiceType: request.posStores.invoiceType as 'e_tax_invoice' | 'full_tax_invoice',
        branchNumber: request.posStores.branchNumber,
        branchName: request.posStores.branchName,
        addressLine: request.posStores.addressLine,
        villageNo: request.posStores.villageNo,
        road: request.posStores.road,
        subDistrict: request.posStores.subDistrict,
        district: request.posStores.district,
        province: request.posStores.province,
        zipCode: request.posStores.zipCode,
        phone: request.posStores.phone,
        email: request.posStores.email,
        supportMessage: request.posStores.supportMessage,
        logoUrl: request.posStores.logoUrl,
        termsAndConditions: request.posStores.termsAndConditions,
        warrantyPolicy: request.posStores.warrantyPolicy
      },
      buyer: request.buyer.entityType === 'individual' ? {
        entityType: 'individual' as const,
        fullName: request.buyer.fullName || '',
        citizenId: '',
        addressLine: request.buyer.addressLine,
        subDistrict: request.buyer.subDistrict,
        district: request.buyer.district,
        province: request.buyer.province,
        zipCode: request.buyer.zipCode,
        phone: request.buyer.phone,
        email: request.buyer.email
      } : {
        entityType: 'company' as const,
        companyType: '',
        companyName: request.buyer.companyName || '',
        companyTaxId: request.buyer.companyTaxId || '',
        branchNumber: '00000',
        branchName: 'สำนักงานใหญ่',
        addressLine: request.buyer.addressLine,
        subDistrict: request.buyer.subDistrict,
        district: request.buyer.district,
        province: request.buyer.province,
        zipCode: request.buyer.zipCode,
        phone: request.buyer.phone,
        email: request.buyer.email
      },
      items: request.invoiceItems,
      summary: request.invoiceSummaries
    };
    
    // Store data in sessionStorage and navigate
    sessionStorage.setItem('invoiceData', JSON.stringify(invoiceData));
    navigate('/invoice-preview');
  };

  const handleDownloadInvoice = async (request: InvoiceRequest) => {
    if (!request.posStores || !request.buyer || !request.invoiceSummaries) {
      toast({
        variant: "destructive",
        title: "ข้อมูลไม่ครบถ้วน",
        description: "ไม่สามารถดาวน์โหลดใบกำกับภาษีได้"
      });
      return;
    }

    try {
      // Map to PDF component format (camelCase)
      const invoiceData = {
        invoice: {
          short_invoice_no: request.shortInvoiceNo,
          invoice_date: request.invoiceDate,
          amount: request.amount
        },
        store: {
          id: request.posStores.posTaxId,
          storeName: request.posStores.storeName,
          posTaxId: request.posStores.posTaxId,
          invoiceType: request.posStores.invoiceType as 'e_tax_invoice' | 'full_tax_invoice',
          branchNumber: request.posStores.branchNumber,
          branchName: request.posStores.branchName,
          addressLine: request.posStores.addressLine,
          villageNo: request.posStores.villageNo,
          road: request.posStores.road,
          subDistrict: request.posStores.subDistrict,
          district: request.posStores.district,
          province: request.posStores.province,
          zipCode: request.posStores.zipCode,
          phone: request.posStores.phone,
          email: request.posStores.email,
          supportMessage: request.posStores.supportMessage,
          logoUrl: request.posStores.logoUrl,
          termsAndConditions: request.posStores.termsAndConditions,
          warrantyPolicy: request.posStores.warrantyPolicy
        },
        buyer: request.buyer.entityType === 'individual' ? {
          entityType: 'individual' as const,
          fullName: request.buyer.fullName || '',
          citizenId: '',
          addressLine: request.buyer.addressLine,
          subDistrict: request.buyer.subDistrict,
          district: request.buyer.district,
          province: request.buyer.province,
          zipCode: request.buyer.zipCode,
          phone: request.buyer.phone,
          email: request.buyer.email
        } : {
          entityType: 'company' as const,
          companyType: '',
          companyName: request.buyer.companyName || '',
          companyTaxId: request.buyer.companyTaxId || '',
          branchNumber: '00000',
          branchName: 'สำนักงานใหญ่',
          addressLine: request.buyer.addressLine,
          subDistrict: request.buyer.subDistrict,
          district: request.buyer.district,
          province: request.buyer.province,
          zipCode: request.buyer.zipCode,
          phone: request.buyer.phone,
          email: request.buyer.email
        },
        items: request.invoiceItems,
        summary: request.invoiceSummaries
      };
      
      // Store data and navigate, trigger download immediately
      sessionStorage.setItem('invoiceData', JSON.stringify(invoiceData));
      sessionStorage.setItem('autoDownload', 'true');
      navigate('/invoice-preview');
      
      toast({
        title: "กำลังดาวน์โหลด",
        description: `กำลังเตรียมไฟล์ PDF...`
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    }
  };

  const handleLogout = async () => {
    await signOut();
  };

  const [authConfig, setAuthConfig] = useState<AuthConfig>({ providers: [], liffId: '' });
  const [linkLineLoading, setLinkLineLoading] = useState(false);
  const [notifySettings, setNotifySettings] = useState<NotifySettings | null>(null);
  const [notifyLoading, setNotifyLoading] = useState(false);
  const [notifySaving, setNotifySaving] = useState(false);
  const [selectedNotifyEvents, setSelectedNotifyEvents] = useState<string[]>([]);
  const [notifyPhone, setNotifyPhone] = useState('');

  useEffect(() => {
    authService.getAuthConfig().then(setAuthConfig);
  }, []);

  const handleLinkLine = async () => {
    if (!authConfig.liffId) return;
    setLinkLineLoading(true);
    try {
      const liff = (await import('@line/liff')).default;
      await liff.init({ liffId: authConfig.liffId });
      if (!liff.isLoggedIn()) {
        liff.login();
        setLinkLineLoading(false);
        return;
      }
      const idToken = liff.getIDToken?.();
      if (idToken) {
        await linkLine(idToken);
      }
    } catch (e) {
      console.error('Link LINE error', e);
    }
    setLinkLineLoading(false);
  };

  const fetchNotifySettings = async () => {
    setNotifyLoading(true);
    const { data, error } = await getNotifySettings();
    if (error) {
      toast({ variant: 'destructive', title: 'โหลดการตั้งค่าไม่สำเร็จ', description: error.message });
    } else if (data) {
      setNotifySettings(data);
      setSelectedNotifyEvents(data.notifyEvents);
      setNotifyPhone(data.phone ?? '');
    }
    setNotifyLoading(false);
  };

  const handleSaveNotifySettings = async () => {
    setNotifySaving(true);
    const { data, error } = await updateNotifySettings({
      notifyEvents: selectedNotifyEvents,
      phone: notifyPhone.trim()
    });
    if (error) {
      toast({ variant: 'destructive', title: 'บันทึกไม่สำเร็จ', description: error.message });
    } else if (data) {
      setNotifySettings(data);
      setNotifyPhone(data.phone ?? '');
      toast({ title: 'บันทึกการตั้งค่าแจ้งเตือนเรียบร้อยแล้ว' });
    }
    setNotifySaving(false);
  };

  const handleSaveStore = async (storeData: any) => {
    try {
      if (editingStore) {
        // Update existing store
        const { error } = await adminService.updatePosStore(editingStore.id, storeData);
        if (error) throw error;

        toast({
          title: "บันทึกสำเร็จ",
          description: "แก้ไขข้อมูลร้านค้าเรียบร้อยแล้ว"
        });
      } else {
        // Create new store (admin only)
        const { error } = await adminService.createPosStore(storeData);
        if (error) throw error;

        toast({
          title: "เพิ่มร้านค้าสำเร็จ",
          description: "เพิ่มร้านค้าใหม่เรียบร้อยแล้ว"
        });
      }

      setIsStoreDialogOpen(false);
      setEditingStore(null);
      fetchStores();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    }
  };

  const handleChangeUserRole = async () => {
    if (!editingUser || !newRole) return;

    try {
      const { error } = await adminService.addUserRole(
        editingUser.id,
        newRole,
        newRole === 'store_owner' ? newRoleStore : undefined
      );

      if (error) throw error;

      toast({
        title: "เปลี่ยน Role สำเร็จ",
        description: "เปลี่ยนสิทธิ์ผู้ใช้เรียบร้อยแล้ว"
      });

      setIsUserRoleDialogOpen(false);
      setEditingUser(null);
      setNewRole('');
      setNewRoleStore('');
      fetchUsers();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    }
  };

  const handleRemoveRole = async (userId: string, role: string, posTaxId: string | null) => {
    const label = role === 'admin' ? t('admin.users.role.admin') : t('admin.users.role.storeOwnerWithTaxId').replace('{posTaxId}', posTaxId || '');
    if (!window.confirm(t('admin.users.confirmRemoveRole')?.replace('{role}', label) || `ยกเลิกสิทธิ์ "${label}" ใช่หรือไม่?`)) return;
    try {
      const { error } = await adminService.removeUserRole(userId, role as 'admin' | 'store_owner');
      if (error) throw error;
      toast({ title: t('admin.users.roleRemoved') || 'ยกเลิกสิทธิ์เรียบร้อยแล้ว' });
      fetchUsers();
    } catch (error: any) {
      toast({ variant: 'destructive', title: t('common.error') || 'เกิดข้อผิดพลาด', description: error?.message });
    }
  };

  const handleSort = (field: 'shortInvoiceNo' | 'invoiceDate') => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleSaveItem = async (itemData: any) => {
    try {
      const { error } = await adminService.updateInvoiceItem(editingItem.id, itemData);
      if (error) throw error;

      toast({
        title: "บันทึกสำเร็จ",
        description: "แก้ไขข้อมูลรายการสินค้าเรียบร้อยแล้ว"
      });

      setIsItemDialogOpen(false);
      setEditingItem(null);
      fetchRequests();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    }
  };

  const handleSaveSummary = async (summaryData: any) => {
    try {
      const { error } = await adminService.updateInvoiceSummary(editingSummary.id, summaryData);
      if (error) throw error;

      toast({
        title: "บันทึกสำเร็จ",
        description: "แก้ไขข้อมูลสรุปยอดเรียบร้อยแล้ว"
      });

      setIsSummaryDialogOpen(false);
      setEditingSummary(null);
      fetchRequests();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    }
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      // ===== LPSA Compliance: Use requests already loaded via adminService/dataAdapter =====
      if (requests.length === 0) {
        toast({
          variant: "destructive",
          title: "ไม่มีข้อมูล",
          description: "ไม่พบข้อมูลที่ตรงตามเงื่อนไข กรุณาปรับตัวกรองแล้วลองใหม่"
        });
        return;
      }

      // Map requests to FormattedInvoiceRequest format for CSV export
      const formattedRequests = requests.map(req => ({
        id: req.id,
        shortInvoiceNo: req.shortInvoiceNo,
        invoiceDate: req.invoiceDate,
        createdAt: req.createdAt,
        status: req.status,
        amount: req.amount,
        posTaxId: req.posTaxId,
        branchNo: req.posStores?.branchNumber || '',
        buyerId: null,
        buyer: req.buyer as any,
        formattedBuyerAddress: formatBuyerAddress(req.buyer as any),
        buyerDisplayName: req.buyer?.entityType === 'individual' 
          ? (req.buyer?.fullName || '-')
          : (req.buyer?.companyName || '-'),
        buyerTaxId: req.buyer?.entityType === 'individual'
          ? '-'
          : (req.buyer?.companyTaxId || '-'),
        storeName: req.posStores?.storeName,
        formattedStoreAddress: req.posStores 
          ? formatStoreAddress({
              addressLine: req.posStores.addressLine,
              villageNo: req.posStores.villageNo,
              road: req.posStores.road,
              subDistrict: req.posStores.subDistrict,
              district: req.posStores.district,
              province: req.posStores.province,
              zipCode: req.posStores.zipCode,
            })
          : undefined,
      }));

      exportInvoiceRequestsToCSV(formattedRequests, 'invoice-requests');
      
      toast({
        title: "Export สำเร็จ",
        description: `ส่งออก ${formattedRequests.length} รายการเรียบร้อยแล้ว`
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "เกิดข้อผิดพลาด",
        description: error.message
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ===== ปัญหาที่ 1: ผู้ใช้ที่ยังไม่ได้รับการอนุมัติ role ต้องไม่สามารถเข้าถึงข้อมูลได้ =====
  if (!userRole) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full text-center p-6">
          <AlertCircle className="h-16 w-16 mx-auto text-amber-500 mb-4" />
          <h1 className="text-xl font-bold mb-2">{t('admin.pending.title')}</h1>
          <p className="text-muted-foreground mb-4">
            {t('admin.pending.message.line1')}<br />
            {t('admin.pending.message.line2')}
          </p>
          <Button onClick={handleLogout} variant="outline">
            <LogOut className="mr-2 h-4 w-4" />
            {t('admin.button.logout')}
          </Button>
        </Card>
      </div>
    );
  }

  const visibleMenuItems = ADMIN_MENU_ITEMS.filter((item) =>
    userRole && item.roles.includes(userRole)
  );

  const handleMenuSelect = (id: string) => {
    setActiveTab(id);
    if (id === 'notify') fetchNotifySettings();
    if (id === 'test-settings') setTestSettingsResult(null);
  };

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" className="border-r border-sidebar-border">
        <SidebarHeader className="border-b border-primary-foreground/20 bg-primary text-primary-foreground">
          <div className="flex items-center justify-between gap-2 px-2 py-2">
            <span className="truncate font-semibold text-sm text-primary-foreground">{t('admin.title')}</span>
            <SidebarTrigger className="text-primary-foreground hover:bg-primary-foreground/20 data-[state=open]:bg-primary-foreground/20" />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {visibleMenuItems.map((item) => {
              const Icon = item.icon;
              return (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    isActive={activeTab === item.id}
                    onClick={() => handleMenuSelect(item.id)}
                    tooltip={t(item.labelKey)}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{t(item.labelKey)}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border">
          <div className="px-2 py-2">
            <p className="text-xs text-muted-foreground truncate" title={user?.email}>
              {user?.email}
            </p>
            <p className="text-xs text-muted-foreground">
              {userRole === 'admin' ? t('admin.role.admin') : t('admin.role.storeOwner')}
            </p>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-primary text-primary-foreground px-4 md:px-6">
          <SidebarTrigger className="-ml-1 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground" />
          <div className="flex flex-1 items-center justify-between gap-2">
            <h1 className="text-lg font-semibold truncate md:text-xl text-primary-foreground">{t('admin.title')}</h1>
            <div className="flex items-center gap-2">
              <LanguageSwitcher className="!text-primary-foreground border-primary-foreground/60 bg-primary-foreground/10 hover:bg-primary-foreground/25 [&>svg]:text-primary-foreground" />
              <Button onClick={handleLogout} variant="secondary" size="sm" className="shrink-0 bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground border-0">
                <LogOut className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">{t('admin.button.logout')}</span>
              </Button>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-4 md:p-6 lg:p-8">
          {/* Notify Settings */}
          {activeTab === 'notify' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  การแจ้งเตือนผ่าน Line OA
                </CardTitle>
                <CardDescription>
                  แนะนำ: ผูกบัญชี LINE ที่แท็บ Dashboard (ปุ่ม "ผูกบัญชี LINE") เพื่อรับการแจ้งเตือนผ่าน Line Official Account (Line OA) — ไม่ต้องใช้ LINE Notify Token อีกต่อไป
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {notifyLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    กำลังโหลด...
                  </div>
                ) : (
                  <>
                    <div className="rounded-lg border bg-muted/50 p-4 text-sm text-muted-foreground">
                      <strong>Line OA:</strong> เปิดหน้านี้ในแอป LINE แล้วกด &quot;ผูกบัญชี LINE&quot; ที่แท็บ Dashboard ระบบจะส่งการแจ้งเตือนไปยังแชทกับ Line OA ของคุณโดยตรง (ใช้เฉพาะ LINE_CHANNEL_ACCESS_TOKEN ไม่มี Line Notify)
                    </div>
                    {notifySettings?.lineEnabled && (
                      <p className="text-sm text-muted-foreground">
                        สถานะ Line: ผูกบัญชีแล้ว — จะรับการแจ้งเตือนทาง Line OA ตาม Event ที่เลือกด้านล่าง
                      </p>
                    )}
                    <div className="space-y-3">
                      <Label>รับการแจ้งเตือนเมื่อ (Event)</Label>
                      <p className="text-sm text-muted-foreground">
                        เลือก Event ที่ต้องการรับการแจ้งเตือน (LINE, Email, SMS ตามช่องทางที่ตั้งค่า)
                      </p>
                      <div className="flex flex-col gap-2">
                        {NOTIFY_EVENT_OPTIONS.map((opt) => (
                          <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedNotifyEvents.includes(opt.value)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedNotifyEvents((prev) => [...prev, opt.value]);
                                } else {
                                  setSelectedNotifyEvents((prev) => prev.filter((x) => x !== opt.value));
                                }
                              }}
                              className="rounded border-input"
                            />
                            <span className="text-sm">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* SMS (Web Hook) */}
                    <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
                      <Label className="text-base font-medium">SMS ผ่าน Web Hook (SMS Provider)</Label>
                      <p className="text-sm text-muted-foreground">
                        ใส่เบอร์โทรศัพท์เพื่อรับการแจ้งเตือนทาง SMS ระบบจะส่ง SMS ผ่าน Web Hook ไปยัง SMS Provider ที่ผู้ดูแลระบบกำหนดใน Backend (.env)
                      </p>
                      <div className="grid gap-2 max-w-xs">
                        <Label htmlFor="notify-phone" className="text-sm">เบอร์โทรศัพท์</Label>
                        <Input
                          id="notify-phone"
                          type="tel"
                          placeholder="เช่น 0812345678"
                          value={notifyPhone}
                          onChange={(e) => setNotifyPhone(e.target.value)}
                          className="max-w-xs"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Event ที่ส่งทาง SMS: สรุปสิ้นวันทาง SMS, แจ้งทาง SMS เมื่อไม่มีคำขอเกิน 1 วัน
                      </p>
                    </div>

                    <Button onClick={handleSaveNotifySettings} disabled={notifySaving}>
                      {notifySaving ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          กำลังบันทึก...
                        </>
                      ) : (
                        'บันทึกการตั้งค่าแจ้งเตือน'
                      )}
                    </Button>

                    {/* Change password */}
                    <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
                      <Label className="text-base font-medium flex items-center gap-2">
                        <KeyRound className="h-4 w-4" />
                        {t('admin.profile.changePassword')}
                      </Label>
                      <Button variant="outline" onClick={() => setIsChangePasswordDialogOpen(true)}>
                        {t('admin.profile.changePassword')}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Test Settings (admin only) */}
          {activeTab === 'test-settings' && userRole === 'admin' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    {t('admin.testSettings.title')}
                  </CardTitle>
                  <CardDescription>
                    {t('admin.testSettings.description')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      disabled={testSettingsLoading}
                      onClick={async () => {
                        setTestSettingsLoading(true);
                        setTestSettingsResult(null);
                        const result = await adminService.testSettings('email');
                        setTestSettingsResult({ ok: result.ok, message: result.message });
                        setTestSettingsLoading(false);
                      }}
                    >
                      {testSettingsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                      {t('admin.testSettings.testEmail')}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={testSettingsLoading}
                      onClick={async () => {
                        setTestSettingsLoading(true);
                        setTestSettingsResult(null);
                        const result = await adminService.testSettings('line');
                        setTestSettingsResult({ ok: result.ok, message: result.message });
                        setTestSettingsLoading(false);
                      }}
                    >
                      {testSettingsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      {t('admin.testSettings.testLine')}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={testSettingsLoading}
                      onClick={async () => {
                        setTestSettingsLoading(true);
                        setTestSettingsResult(null);
                        const result = await adminService.testSettings('dbd');
                        setTestSettingsResult({ ok: result.ok, message: result.message });
                        setTestSettingsLoading(false);
                      }}
                    >
                      {testSettingsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      {t('admin.testSettings.testDbd')}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={testSettingsLoading}
                      onClick={async () => {
                        setTestSettingsLoading(true);
                        setTestSettingsResult(null);
                        const result = await adminService.testSettings('rd');
                        setTestSettingsResult({ ok: result.ok, message: result.message });
                        setTestSettingsLoading(false);
                      }}
                    >
                      {testSettingsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      {t('admin.testSettings.testRd')}
                    </Button>
                  </div>
                  {testSettingsResult && (
                    <div className={`rounded-lg border p-4 text-sm ${testSettingsResult.ok ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' : 'bg-destructive/10 border-destructive/30'}`}>
                      <span className="font-medium">{t('admin.testSettings.result')}: </span>
                      {testSettingsResult.message}
                    </div>
                  )}
                </CardContent>
              </Card>
          )}

          {/* Dashboard */}
          {activeTab === 'dashboard' && (
            <>
              {authConfig.providers.includes('line') && authConfig.liffId && (
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle className="text-base">ผูกบัญชี LINE</CardTitle>
                    <CardDescription>
                      ผูกบัญชี LINE เพื่อเข้าสู่ระบบด้วย LINE ได้ในครั้งถัดไป (เปิดหน้านี้ในแอป LINE แล้วกดปุ่มด้านล่าง)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" disabled={linkLineLoading} onClick={handleLinkLine}>
                      {linkLineLoading ? 'กำลังผูก...' : 'ผูกบัญชี LINE'}
                    </Button>
                  </CardContent>
                </Card>
              )}
              <InvoiceDashboard
                userRole={userRole}
                userId={user?.id}
                stores={stores}
              />
            </>
          )}

          {activeTab === 'users' && userRole === 'admin' && (
              <Card>
                <CardHeader>
                  <CardTitle>{t('admin.users.title')}</CardTitle>
                  <CardDescription>
                    {t('admin.users.description').replace('{count}', String(users.length))}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('admin.users.email')}</TableHead>
                        <TableHead>{t('admin.users.name')}</TableHead>
                        <TableHead>{t('admin.users.statusLabel')}</TableHead>
                        <TableHead>{t('admin.users.role')}</TableHead>
                        <TableHead className="text-right">{t('admin.users.actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell>{u.email}</TableCell>
                          <TableCell>{u.fullName || '-'}</TableCell>
                          <TableCell>
                            <span className="text-sm">
                              {u.emailVerified === false
                                ? t('admin.users.status.notVerified')
                                : u.isApproved === false
                                  ? t('admin.users.status.pendingApproval')
                                  : t('admin.users.status.active')}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 items-center">
                              {u.roles.length === 0 ? (
                                <Badge variant="secondary">{t('admin.users.noRole')}</Badge>
                              ) : (
                                u.roles.map((r, idx) => (
                                  <Badge key={idx} variant={r.role === 'admin' ? 'default' : 'secondary'} className="flex items-center gap-0.5 pr-1">
                                    {r.role === 'admin'
                                      ? t('admin.users.role.admin')
                                      : t('admin.users.role.storeOwnerWithTaxId').replace('{posTaxId}', r.posTaxId || '')}
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveRole(u.id, r.role, r.posTaxId)}
                                      className="ml-0.5 rounded hover:bg-muted p-0.5"
                                      title={t('admin.users.removeRole')}
                                      aria-label={t('admin.users.removeRole')}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </Badge>
                                ))
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1 flex-wrap">
                              {u.emailVerified === false && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  title={t('admin.users.resendVerification')}
                                  onClick={async () => {
                                    const result = await adminService.resendVerificationEmail(u.id);
                                    if (result.ok) toast({ title: result.message });
                                    else toast({ variant: 'destructive', title: result.message });
                                  }}
                                >
                                  <Mail className="h-4 w-4 mr-1" />
                                  {t('admin.users.resendVerification')}
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingUser(u);
                                  setIsUserRoleDialogOpen(true);
                                }}
                              >
                                <Edit className="h-4 w-4 mr-1" />
                                {t('admin.users.changeRole')}
                              </Button>
                              {u.id !== user?.id && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={async () => {
                                    if (!window.confirm(t('admin.users.confirmDelete'))) return;
                                    const { error } = await adminService.deleteUser(u.id);
                                    if (error) toast({ variant: 'destructive', title: error.message });
                                    else { toast({ title: t('admin.users.deleted') }); fetchUsers(); }
                                  }}
                                >
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  {t('admin.users.deleteUser')}
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
          )}

          {activeTab === 'stores' && (
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>{t('admin.stores.title')}</CardTitle>
                    <CardDescription>
                      {t('admin.stores.description').replace('{count}', String(stores.length))}
                    </CardDescription>
                  </div>
                  {userRole === 'admin' && (
                    <Button onClick={() => {
                      setEditingStore(null);
                      setIsStoreDialogOpen(true);
                    }}>
                      <Plus className="mr-2 h-4 w-4" />
                      {t('admin.stores.addStore')}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('admin.stores.taxId')}</TableHead>
                      <TableHead>{t('admin.stores.name')}</TableHead>
                      <TableHead>{t('admin.stores.branch')}</TableHead>
                      <TableHead>{t('admin.stores.phone')}</TableHead>
                      <TableHead>{t('admin.stores.email')}</TableHead>
                      <TableHead className="text-right">{t('admin.stores.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stores.map((store) => (
                      <TableRow key={store.id}>
                        <TableCell className="font-mono">{store.posTaxId}</TableCell>
                        <TableCell>{store.storeName}</TableCell>
                        <TableCell>{store.branchName} ({store.branchNumber})</TableCell>
                        <TableCell>{store.phone}</TableCell>
                        <TableCell>{store.email}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingStore(store);
                              setIsStoreDialogOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4 mr-1" />
                            {t('admin.stores.edit')}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {activeTab === 'reports' && (
            <InvoiceReportCard 
              userRole={userRole}
              userId={user?.id}
              stores={stores}
            />
          )}

          {activeTab === 'tourist-refunds' && (
            <Card>
              <CardHeader>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle>{t('admin.tourist.title')}</CardTitle>
                      <CardDescription>
                        {t('admin.tourist.total').replace('{count}', String(touristRefunds.length))}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          if (touristRefunds.length === 0) {
                            toast({
                              variant: "destructive",
                              title: t('admin.tourist.export.noData.title'),
                              description: t('admin.tourist.export.noData.description')
                            });
                            return;
                          }
                          exportTouristVatRefundsToCSV(touristRefunds, 'tourist-vat-refunds');
                          toast({
                            title: "Export CSV",
                            description: t('admin.tourist.export.success').replace('{count}', String(touristRefunds.length))
                          });
                        }}
                        disabled={isExporting}
                      >
                        {isExporting ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <FileDown className="mr-2 h-4 w-4" />
                        )}
                        Export CSV
                      </Button>
                      <div className="w-64">
                        <Select value={selectedStore} onValueChange={setSelectedStore}>
                          <SelectTrigger>
                            <SelectValue placeholder={t('admin.tourist.filter.store')} />
                          </SelectTrigger>
                          <SelectContent>
                            {userRole === 'admin' && (
                              <SelectItem value="all">{t('admin.tourist.filter.allStores')}</SelectItem>
                            )}
                            {stores.map((store) => (
                              <SelectItem key={store.id} value={store.posTaxId}>
                                {store.storeName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {touristRefunds.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    {t('admin.tourist.empty')}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('admin.tourist.table.invoiceNo')}</TableHead>
                          <TableHead>{t('admin.tourist.table.invoiceDate')}</TableHead>
                          <TableHead>{t('admin.tourist.table.storeName')}</TableHead>
                          <TableHead>{t('admin.tourist.table.touristName')}</TableHead>
                          <TableHead>{t('admin.tourist.table.passportNo')}</TableHead>
                          <TableHead>{t('admin.tourist.table.country')}</TableHead>
                          <TableHead>{t('admin.tourist.table.totalAmount')}</TableHead>
                          <TableHead>{t('admin.tourist.table.status')}</TableHead>
                          <TableHead>{t('admin.tourist.table.requestDate')}</TableHead>
                          <TableHead className="text-right">{t('admin.tourist.table.actions')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {touristRefunds.map((refund) => (
                          <TableRow key={refund.id}>
                            <TableCell className="font-medium">
                              {refund.shortInvoiceNo}
                            </TableCell>
                            <TableCell>
                              {format(new Date(refund.invoiceDate), 'd MMM yyyy', { locale: th })}
                            </TableCell>
                            <TableCell>
                              {refund.store?.storeName || '-'}
                            </TableCell>
                            <TableCell>
                              {refund.tourist?.firstName} {refund.tourist?.lastName}
                            </TableCell>
                            <TableCell className="font-mono">
                              {refund.tourist?.passportNo || '-'}
                            </TableCell>
                            <TableCell>
                              {refund.tourist?.country || '-'}
                            </TableCell>
                            <TableCell className="font-mono">
                              ฿{refund.totalAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(refund.status)}
                            </TableCell>
                            <TableCell>
                              {format(new Date(refund.createdAt), 'd MMM yyyy HH:mm', { locale: th })}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={async () => {
                                    try {
                                      // Fetch full refund details
                                      const { touristVatRefundService } = await import('@/services/tourist-vat-refund.service');
                                      const fullRefund = await touristVatRefundService.getTouristVatRefundById(refund.id);
                                      setSelectedTouristRefund(fullRefund);
                                      setIsTouristRefundDialogOpen(true);
                                    } catch (error: any) {
                                      toast({
                                        variant: "destructive",
                                        title: "เกิดข้อผิดพลาด",
                                        description: error.message || "ไม่สามารถโหลดรายละเอียดได้"
                                      });
                                    }
                                  }}
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  {t('admin.tourist.table.view')}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {activeTab === 'invoices' && (
            <Card>
              <CardHeader>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle>รายการคำขอใบกำกับภาษี</CardTitle>
                      <CardDescription>
                        ทั้งหมด {requests.length} รายการ
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        onClick={handleExportCSV}
                        disabled={isExporting}
                      >
                        {isExporting ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <FileDown className="mr-2 h-4 w-4" />
                        )}
                        Export CSV
                      </Button>
                      <div className="w-64">
                      <Select value={selectedStore} onValueChange={setSelectedStore}>
                        <SelectTrigger>
                          <SelectValue placeholder="เลือกร้านค้า" />
                        </SelectTrigger>
                        <SelectContent>
                          {userRole === 'admin' && (
                            <SelectItem value="all">ทุกร้านค้า</SelectItem>
                          )}
                          {stores.map((store) => (
                            <SelectItem key={store.id} value={store.posTaxId}>
                              {store.storeName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      </div>
                    </div>
                  </div>
                  
                  {/* Filters Row 1 */}
                  <div className="grid grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="filter-invoice-no">เลขที่ใบกำกับย่อ</Label>
                      <Input
                        id="filter-invoice-no"
                        placeholder="ค้นหา..."
                        value={filterInvoiceNo}
                        onChange={(e) => setFilterInvoiceNo(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="filter-requester-name">ชื่อผู้ขอ</Label>
                      <Input
                        id="filter-requester-name"
                        placeholder="ค้นหาชื่อ..."
                        value={filterRequesterName}
                        onChange={(e) => setFilterRequesterName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="filter-status">สถานะ</Label>
                      <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger id="filter-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">ทั้งหมด</SelectItem>
                          <SelectItem value="pending">รอดำเนินการ</SelectItem>
                          <SelectItem value="completed">เสร็จสิ้น</SelectItem>
                          <SelectItem value="failed">ล้มเหลว</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="filter-date-from">วันที่ใบกำกับ (เริ่มต้น)</Label>
                      <Input
                        id="filter-date-from"
                        type="date"
                        value={filterDateFrom}
                        onChange={(e) => setFilterDateFrom(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Filters Row 2 */}
                  <div className="grid grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="filter-date-to">วันที่ใบกำกับ (สิ้นสุด)</Label>
                      <Input
                        id="filter-date-to"
                        type="date"
                        value={filterDateTo}
                        onChange={(e) => setFilterDateTo(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="filter-created-from">วันที่ขอ (เริ่มต้น)</Label>
                      <Input
                        id="filter-created-from"
                        type="date"
                        value={filterCreatedDateFrom}
                        onChange={(e) => setFilterCreatedDateFrom(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="filter-created-to">วันที่ขอ (สิ้นสุด)</Label>
                      <Input
                        id="filter-created-to"
                        type="date"
                        value={filterCreatedDateTo}
                        onChange={(e) => setFilterCreatedDateTo(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2 flex items-end">
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setFilterInvoiceNo('');
                          setFilterRequesterName('');
                          setFilterStatus('all');
                          setFilterDateFrom('');
                          setFilterDateTo('');
                          setFilterCreatedDateFrom('');
                          setFilterCreatedDateTo('');
                        }}
                        className="w-full"
                      >
                        ล้าง Filter
                      </Button>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {requests.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    ยังไม่มีคำขอใบกำกับภาษี
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead 
                            className="cursor-pointer hover:bg-muted/50"
                            onClick={() => handleSort('shortInvoiceNo')}
                          >
                            เลขที่ใบกำกับย่อ {sortField === 'shortInvoiceNo' && (sortDirection === 'asc' ? '↑' : '↓')}
                          </TableHead>
                          <TableHead 
                            className="cursor-pointer hover:bg-muted/50"
                            onClick={() => handleSort('invoiceDate')}
                          >
                            วันที่ {sortField === 'invoiceDate' && (sortDirection === 'asc' ? '↑' : '↓')}
                          </TableHead>
                          <TableHead>ชื่อร้านค้า</TableHead>
                          <TableHead>ผู้ขอ</TableHead>
                          <TableHead>จำนวนเงิน</TableHead>
                          <TableHead>สถานะ</TableHead>
                          <TableHead>วันที่ขอ</TableHead>
                          <TableHead className="text-right">การจัดการ</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {requests.map((request) => (
                          <TableRow key={request.id}>
                            <TableCell className="font-medium">
                              {request.shortInvoiceNo}
                            </TableCell>
                            <TableCell>
                              {format(new Date(request.invoiceDate), 'd MMM yyyy', { locale: th })}
                            </TableCell>
                            <TableCell>
                              {request.posStores?.storeName || '-'}
                            </TableCell>
                            <TableCell>
                              {request.buyer?.entityType === 'individual' 
                                ? request.buyer.fullName 
                                : request.buyer?.companyName}
                            </TableCell>
                            <TableCell className="font-mono">
                              ฿{request.amount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(request.status)}
                            </TableCell>
                            <TableCell>
                              {format(new Date(request.createdAt), 'd MMM yyyy HH:mm', { locale: th })}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleViewInvoice(request)}
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  ดู
                                </Button>
                                <Button
                                  size="sm"
                                  variant="default"
                                  onClick={() => handleDownloadInvoice(request)}
                                >
                                  <Download className="h-4 w-4 mr-1" />
                                  ดาวน์โหลด
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {activeTab === 'edit-data' && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>เลือกใบกำกับภาษีที่ต้องการแก้ไข</CardTitle>
                  <CardDescription>
                    เลือกใบกำกับภาษีเพื่อแก้ไขรายการสินค้าและสรุปยอด
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="w-64 mb-4">
                    <Select value={selectedStore} onValueChange={setSelectedStore}>
                      <SelectTrigger>
                        <SelectValue placeholder="เลือกร้านค้า" />
                      </SelectTrigger>
                      <SelectContent>
                        {userRole === 'admin' && (
                          <SelectItem value="all">ทุกร้านค้า</SelectItem>
                        )}
                        {stores.map((store) => (
                          <SelectItem key={store.id} value={store.posTaxId}>
                            {store.storeName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {requests.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      ยังไม่มีคำขอใบกำกับภาษี
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {requests.map((request) => (
                        <Card key={request.id} className="border-2">
                          <CardHeader>
                            <div className="flex justify-between items-start">
                              <div>
                                <CardTitle className="text-lg">
                                  {request.shortInvoiceNo}
                                </CardTitle>
                                <CardDescription>
                                  {format(new Date(request.invoiceDate), 'd MMM yyyy', { locale: th })} • 
                                  {request.posStores?.storeName}
                                </CardDescription>
                              </div>
                              <Button
                                size="sm"
                                variant={selectedInvoiceForEdit?.id === request.id ? "default" : "outline"}
                                onClick={() => setSelectedInvoiceForEdit(
                                  selectedInvoiceForEdit?.id === request.id ? null : request
                                )}
                              >
                                {selectedInvoiceForEdit?.id === request.id ? "ซ่อน" : "แสดง"}
                              </Button>
                            </div>
                          </CardHeader>

                          {selectedInvoiceForEdit?.id === request.id && (
                            <CardContent className="space-y-6">
                              {/* Invoice Items */}
                              <div>
                                <h3 className="font-semibold mb-3">รายการสินค้า</h3>
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead>ลำดับ</TableHead>
                                      <TableHead>รหัส</TableHead>
                                      <TableHead>ชื่อสินค้า</TableHead>
                                      <TableHead>จำนวน</TableHead>
                                      <TableHead>ราคา</TableHead>
                                      <TableHead>ยอดรวม</TableHead>
                                      <TableHead>VAT</TableHead>
                                      <TableHead className="text-right">จัดการ</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {request.invoiceItems?.map((item) => (
                                      <TableRow key={item.id}>
                                        <TableCell>{item.itemSequence}</TableCell>
                                        <TableCell className="font-mono">{item.itemCode || '-'}</TableCell>
                                        <TableCell>{item.itemName}</TableCell>
                                        <TableCell>{item.quantity}</TableCell>
                                        <TableCell>{item.unitPrice.toFixed(2)}</TableCell>
                                        <TableCell>{item.lineTotal.toFixed(2)}</TableCell>
                                        <TableCell>
                                          <Badge variant={item.hasVat ? "default" : "secondary"}>
                                            {item.hasVat ? 'V' : 'N'}
                                          </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                              setEditingItem(mapInvoiceItemToCamelCase(item));
                                              setIsItemDialogOpen(true);
                                            }}
                                          >
                                            <Edit className="h-4 w-4 mr-1" />
                                            แก้ไข
                                          </Button>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>

                              {/* Invoice Summary */}
                              {request.invoiceSummaries && (
                                <div>
                                  <div className="flex justify-between items-center mb-3">
                                    <h3 className="font-semibold">สรุปยอด</h3>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setEditingSummary(mapInvoiceSummaryToCamelCase(request.invoiceSummaries!));
                                        setIsSummaryDialogOpen(true);
                                      }}
                                    >
                                      <Edit className="h-4 w-4 mr-1" />
                                      แก้ไข
                                    </Button>
                                  </div>
                                  <div className="grid grid-cols-3 gap-4 bg-muted p-4 rounded-lg">
                                    <div>
                                      <p className="text-sm text-muted-foreground">ยอดรวมสินค้า</p>
                                      <p className="font-semibold">{request.invoiceSummaries.subtotal.toFixed(2)}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">ส่วนลด</p>
                                      <p className="font-semibold text-red-600">{request.invoiceSummaries.totalDiscount.toFixed(2)}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">มูลค่ามี VAT</p>
                                      <p className="font-semibold">{request.invoiceSummaries.vatableAmount.toFixed(2)}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">มูลค่าไม่มี VAT</p>
                                      <p className="font-semibold">{request.invoiceSummaries.nonVatableAmount.toFixed(2)}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">VAT 7%</p>
                                      <p className="font-semibold text-green-600">{request.invoiceSummaries.vatAmount.toFixed(2)}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">ยอดรวมสุทธิ</p>
                                      <p className="font-semibold text-lg">{request.invoiceSummaries.netAmount.toFixed(2)}</p>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          )}
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </SidebarInset>

      {/* Store Dialog */}
      <StoreDialog
        open={isStoreDialogOpen}
        onOpenChange={setIsStoreDialogOpen}
        store={editingStore}
        onSave={handleSaveStore}
        isAdmin={userRole === 'admin'}
      />

      {/* Item Edit Dialog */}
      <ItemEditDialog
        open={isItemDialogOpen}
        onOpenChange={setIsItemDialogOpen}
        item={editingItem}
        onSave={handleSaveItem}
      />

      {/* Summary Edit Dialog */}
      <SummaryEditDialog
        open={isSummaryDialogOpen}
        onOpenChange={setIsSummaryDialogOpen}
        summary={editingSummary}
        onSave={handleSaveSummary}
      />

      <TouristRefundDetailDialog
        refund={selectedTouristRefund}
        open={isTouristRefundDialogOpen}
        onOpenChange={setIsTouristRefundDialogOpen}
      />

      {/* Change Password Dialog */}
      <Dialog open={isChangePasswordDialogOpen} onOpenChange={(open) => { setIsChangePasswordDialogOpen(open); if (!open) { setChangePasswordCurrent(''); setChangePasswordNew(''); setChangePasswordConfirm(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.profile.changePassword')}</DialogTitle>
            <DialogDescription>
              {t('admin.profile.changePasswordDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t('admin.profile.currentPassword')}</Label>
              <Input
                type="password"
                value={changePasswordCurrent}
                onChange={(e) => setChangePasswordCurrent(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('admin.profile.newPassword')}</Label>
              <Input
                type="password"
                value={changePasswordNew}
                onChange={(e) => setChangePasswordNew(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('admin.profile.confirmPassword')}</Label>
              <Input
                type="password"
                value={changePasswordConfirm}
                onChange={(e) => setChangePasswordConfirm(e.target.value)}
                placeholder="••••••••"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsChangePasswordDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={changePasswordSaving || !changePasswordCurrent || changePasswordNew.length < 8 || changePasswordNew !== changePasswordConfirm}
              onClick={async () => {
                if (changePasswordNew !== changePasswordConfirm) {
                  toast({ variant: 'destructive', title: t('auth.validation.passwordMismatch') });
                  return;
                }
                setChangePasswordSaving(true);
                const { data, error } = await changePassword({
                  currentPassword: changePasswordCurrent,
                  newPassword: changePasswordNew
                });
                setChangePasswordSaving(false);
                if (error) {
                  toast({ variant: 'destructive', title: error.message });
                  return;
                }
                toast({ title: data?.message || t('admin.profile.submitPassword') });
                setIsChangePasswordDialogOpen(false);
                setChangePasswordCurrent('');
                setChangePasswordNew('');
                setChangePasswordConfirm('');
              }}
            >
              {changePasswordSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t('admin.profile.submitPassword')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Role Dialog */}
      {userRole === 'admin' && (
        <Dialog open={isUserRoleDialogOpen} onOpenChange={setIsUserRoleDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>เปลี่ยนสิทธิ์ผู้ใช้</DialogTitle>
              <DialogDescription>
                เพิ่มสิทธิ์ให้กับ {editingUser?.email} (ยกเลิกสิทธิ์ให้กดปุ่มถังขยะข้างสิทธิ์ในตาราง)
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>สิทธิ์</Label>
                <Select value={newRole} onValueChange={setNewRole}>
                  <SelectTrigger>
                    <SelectValue placeholder="เลือกสิทธิ์" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">ผู้ดูแลระบบ</SelectItem>
                    <SelectItem value="store_owner">เจ้าของร้าน</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {newRole === 'store_owner' && (
                <div className="space-y-2">
                  <Label>ร้านค้า</Label>
                  <Select value={newRoleStore} onValueChange={setNewRoleStore}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือกร้านค้า" />
                    </SelectTrigger>
                    <SelectContent>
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
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsUserRoleDialogOpen(false)}>
                ยกเลิก
              </Button>
              <Button onClick={handleChangeUserRole} disabled={!newRole || (newRole === 'store_owner' && !newRoleStore)}>
                บันทึก
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </SidebarProvider>
  );
};

export default Admin;
