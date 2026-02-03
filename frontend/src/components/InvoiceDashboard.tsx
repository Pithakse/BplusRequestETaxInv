import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { format, subDays, startOfDay, startOfMonth, isWithinInterval } from "date-fns";
import { th } from "date-fns/locale";
import { FileText, Clock, CheckCircle, AlertCircle, TrendingUp, Calendar } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { PosStoreData } from "@/adapters/types";
import { useLanguage } from "@/contexts/LanguageContext";

interface InvoiceDashboardProps {
  userRole: "admin" | "store_owner" | null;
  userId?: string;
  stores: PosStoreData[];
}

interface DailyData {
  date: string;
  count: number;
  amount: number;
}

interface StatusData {
  name: string;
  value: number;
  color: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "hsl(var(--chart-3))",
  completed: "hsl(var(--chart-2))",
  failed: "hsl(var(--chart-1))",
  cancelled: "hsl(var(--muted))",
};

const STATUS_LABELS: Record<string, { th: string; en: string }> = {
  pending: { th: "รอดำเนินการ", en: "Pending" },
  completed: { th: "เสร็จสิ้น", en: "Completed" },
  failed: { th: "ล้มเหลว", en: "Failed" },
  cancelled: { th: "ยกเลิก", en: "Cancelled" },
};

export default function InvoiceDashboard({ userRole, userId, stores }: InvoiceDashboardProps) {
  const { language, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [selectedStore, setSelectedStore] = useState<string>("all");
  const [invoiceRequests, setInvoiceRequests] = useState<any[]>([]);
  const [touristRefunds, setTouristRefunds] = useState<any[]>([]);

  // Set default store for store_owner
  useEffect(() => {
    if (userRole === "store_owner" && stores.length > 0) {
      setSelectedStore(stores[0].posTaxId);
    }
  }, [userRole, stores]);

  // Fetch invoice requests and tourist VAT refunds
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const storeFilter = selectedStore === "all" ? undefined : selectedStore;
        const [invoiceResult, touristResult] = await Promise.all([
          adminService.getInvoiceRequests(storeFilter),
          adminService.getTouristVatRefunds(storeFilter)
        ]);
        setInvoiceRequests(invoiceResult.requests || []);
        setTouristRefunds(touristResult.refunds || []);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedStore]);

  // Calculate metrics (รวมทั้ง invoice requests และ tourist VAT refunds)
  const metrics = useMemo(() => {
    const today = startOfDay(new Date());
    const monthStart = startOfMonth(new Date());

    // Invoice requests
    const todayRequests = invoiceRequests.filter((r) => {
      const createdAt = new Date(r.created_at || r.createdAt);
      return createdAt >= today;
    });

    const monthRequests = invoiceRequests.filter((r) => {
      const createdAt = new Date(r.created_at || r.createdAt);
      return createdAt >= monthStart;
    });

    const pendingRequests = invoiceRequests.filter((r) => r.status === "pending");

    // Tourist VAT refunds
    const todayTouristRefunds = touristRefunds.filter((r) => {
      const createdAt = new Date(r.createdAt || r.created_at);
      return createdAt >= today;
    });

    const monthTouristRefunds = touristRefunds.filter((r) => {
      const createdAt = new Date(r.createdAt || r.created_at);
      return createdAt >= monthStart;
    });

    const pendingTouristRefunds = touristRefunds.filter((r) => r.status === "pending");

    const monthTotal = monthRequests.reduce((sum, r) => sum + (r.amount || 0), 0);
    const monthTouristTotal = monthTouristRefunds.reduce((sum, r) => sum + (r.totalAmount || 0), 0);

    return {
      todayCount: todayRequests.length + todayTouristRefunds.length,
      monthCount: monthRequests.length + monthTouristRefunds.length,
      pendingCount: pendingRequests.length + pendingTouristRefunds.length,
      monthTotal: monthTotal + monthTouristTotal,
      invoiceCount: monthRequests.length,
      touristCount: monthTouristRefunds.length,
    };
  }, [invoiceRequests, touristRefunds]);

  // Calculate daily data for last 7 days (รวมทั้ง invoice requests และ tourist VAT refunds)
  const dailyData = useMemo((): DailyData[] => {
    const days: DailyData[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dayStart = startOfDay(date);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);

      const dayRequests = invoiceRequests.filter((r) => {
        const createdAt = new Date(r.created_at || r.createdAt);
        return isWithinInterval(createdAt, { start: dayStart, end: dayEnd });
      });

      const dayTouristRefunds = touristRefunds.filter((r) => {
        const createdAt = new Date(r.createdAt || r.created_at);
        return isWithinInterval(createdAt, { start: dayStart, end: dayEnd });
      });

      days.push({
        date: format(date, "dd MMM", { locale: th }),
        count: dayRequests.length + dayTouristRefunds.length,
        amount: dayRequests.reduce((sum, r) => sum + (r.amount || 0), 0) + 
                dayTouristRefunds.reduce((sum, r) => sum + (r.totalAmount || 0), 0),
      });
    }
    return days;
  }, [invoiceRequests, touristRefunds]);

  // Calculate status distribution (รวมทั้ง invoice requests และ tourist VAT refunds)
  const statusData = useMemo((): StatusData[] => {
    const statusCounts: Record<string, number> = {};
    
    // Count invoice requests
    invoiceRequests.forEach((r) => {
      statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
    });
    
    // Count tourist VAT refunds (map status if needed)
    touristRefunds.forEach((r) => {
      const status = r.status === 'submitted' ? 'pending' : r.status; // Map submitted to pending for consistency
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    return Object.entries(statusCounts).map(([status, count]) => ({
      name: STATUS_LABELS[status]?.[language] || status,
      value: count,
      color: STATUS_COLORS[status] || "hsl(var(--muted))",
    }));
  }, [invoiceRequests, touristRefunds, language]);

  // Calculate 30-day trend (รวมทั้ง invoice requests และ tourist VAT refunds)
  const trendData = useMemo((): DailyData[] => {
    const days: DailyData[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dayStart = startOfDay(date);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);

      const dayRequests = invoiceRequests.filter((r) => {
        const createdAt = new Date(r.created_at || r.createdAt);
        return isWithinInterval(createdAt, { start: dayStart, end: dayEnd });
      });

      const dayTouristRefunds = touristRefunds.filter((r) => {
        const createdAt = new Date(r.createdAt || r.created_at);
        return isWithinInterval(createdAt, { start: dayStart, end: dayEnd });
      });

      days.push({
        date: format(date, "dd/MM", { locale: th }),
        count: dayRequests.length + dayTouristRefunds.length,
        amount: dayRequests.reduce((sum, r) => sum + (r.amount || 0), 0) + 
                dayTouristRefunds.reduce((sum, r) => sum + (r.totalAmount || 0), 0),
      });
    }
    return days;
  }, [invoiceRequests, touristRefunds]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency: "THB",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardContent className="pt-6">
              <Skeleton className="h-[300px] w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <Skeleton className="h-[300px] w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Store Filter for Admin */}
      {userRole === "admin" && stores.length > 0 && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {t("dashboard.filter.selectStore")}
          </span>
          <Select value={selectedStore} onValueChange={setSelectedStore}>
            <SelectTrigger className="w-[250px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t("dashboard.filter.allStores")}
              </SelectItem>
              {stores.map((store) => (
                <SelectItem key={store.posTaxId} value={store.posTaxId}>
                  {store.storeName} ({store.branchName})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("dashboard.metric.todayRequests")}
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.todayCount}</div>
            <p className="text-xs text-muted-foreground">
              {t("dashboard.metric.today.breakdown")
                .replace(
                  "{taxCount}",
                  String(
                    metrics.todayCount -
                      touristRefunds.filter((r) => {
                        const createdAt = new Date(r.createdAt || r.created_at);
                        return createdAt >= startOfDay(new Date());
                      }).length
                  )
                )
                .replace(
                  "{touristCount}",
                  String(
                    touristRefunds.filter((r) => {
                      const createdAt = new Date(r.createdAt || r.created_at);
                      return createdAt >= startOfDay(new Date());
                    }).length
                  )
                )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("dashboard.metric.thisMonthRequests")}
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.monthCount}</div>
            <p className="text-xs text-muted-foreground">
              {t("dashboard.metric.thisMonth.breakdown")
                .replace("{taxCount}", String(metrics.invoiceCount))
                .replace("{touristCount}", String(metrics.touristCount))}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("dashboard.metric.pending")}
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{metrics.pendingCount}</div>
            <p className="text-xs text-muted-foreground">
              {t("dashboard.metric.requestsUnit")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("dashboard.metric.thisMonthTotal")}
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {formatCurrency(metrics.monthTotal)}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("dashboard.metric.currencyUnit")}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart - 7 Days */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {t("dashboard.chart.last7Days.title")}
            </CardTitle>
            <CardDescription>
              {t("dashboard.chart.last7Days.subtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="date" className="text-xs" />
                <YAxis className="text-xs" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number) => [value, t("dashboard.chart.last7Days.tooltipLabel")]}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Pie Chart - Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {t("dashboard.chart.statusDistribution.title")}
            </CardTitle>
            <CardDescription>
              {t("dashboard.chart.statusDistribution.subtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                {t("dashboard.chart.statusDistribution.noData")}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Line Chart - 30 Day Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {t("dashboard.chart.trend30Days.title")}
          </CardTitle>
          <CardDescription>
            {t("dashboard.chart.trend30Days.subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="date" className="text-xs" interval={4} />
              <YAxis
                className="text-xs"
                tickFormatter={(value) =>
                  value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value.toString()
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
                formatter={(value: number) => [
                  formatCurrency(value),
                  t("dashboard.chart.trend30Days.tooltipAmount"),
                ]}
              />
              <Line
                type="monotone"
                dataKey="amount"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
