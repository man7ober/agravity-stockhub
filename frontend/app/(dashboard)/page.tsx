"use client";

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  Package, 
  ShoppingCart, 
  Truck, 
  AlertTriangle, 
  Calendar,
  TrendingUp,
  BarChart3
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer 
} from 'recharts';
import { apiFetch } from '@/lib/api';

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    Processing: 'bg-blue-50 text-blue-700 border border-blue-200',
    Delivered: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    Cancelled: 'bg-red-50 text-red-700 border border-red-200',
    Low: 'bg-amber-50 text-amber-700 border border-amber-200',
    Critical: 'bg-red-50 text-red-700 border border-red-200',
  };
  return (
    <span className={`px-2.5 py-1 rounded-md text-xs font-medium ${styles[status] || 'bg-stone-100 text-stone-700 border border-stone-200'}`}>
      {status}
    </span>
  );
};

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState('');

  useEffect(() => {
    setToday(new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));

    let activeController: AbortController | null = null;

    const fetchDashboard = async (showLoading = true) => {
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      if (showLoading) setLoading(true);
      try {
        const json = await apiFetch('/dashboard', {
          cache: 'no-store',
          signal: controller.signal,
        });
        setData(json);
      } catch (e: any) {
        if (e?.name !== 'AbortError') {
          console.error(e);
        }
      } finally {
        if (showLoading && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard(true);

    // Poll every 5s only while the browser tab is visible
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchDashboard(false);
      }
    }, 5000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchDashboard(false);
      }
    };
    const handleProfileUpdate = () => fetchDashboard(false);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('profileUpdated', handleProfileUpdate);

    return () => {
      activeController?.abort();
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('profileUpdated', handleProfileUpdate);
    };
  }, []);

  const kpiData = useMemo(() => [
    { 
      title: 'Total Stock', 
      value: data?.kpiData?.totalStock || 0, 
      icon: Package,
      color: '#D97757',
    },
    { 
      title: 'Total Orders', 
      value: data?.kpiData?.totalOrders ?? 0, 
      icon: ShoppingCart, 
      color: '#10b981',
    },
    { 
      title: 'Active Shipments', 
      value: data?.kpiData?.activeShipments || 0, 
      icon: Truck,
      color: '#f59e0b',
    },
    { 
      title: 'Low Stock Items', 
      value: data?.kpiData?.lowStockItems || 0, 
      icon: AlertTriangle,
      color: '#ef4444',
    },
  ], [data?.kpiData]);

  const getActionText = (type: string, quantity: number) => {
    switch (type) {
      case 'IN': return `Stock In: ${quantity} units`;
      case 'OUT': return `Stock Out: ${quantity} units`;
      case 'ADJUST': return `Stock Adjusted: ${quantity} units`;
      case 'RESERVE': return `Stock Reserved: ${quantity} units`;
      case 'UNRESERVE': return `Stock Unreserved: ${quantity} units`;
      default: return `${type} ${quantity} units`;
    }
  };

  const getShortType = (type: string) => {
    switch (type) {
      case 'IN': return 'IN';
      case 'OUT': return 'OUT';
      case 'ADJUST': return 'ADJ';
      case 'RESERVE': return 'RSV';
      case 'UNRESERVE': return 'UNR';
      default: return type.substring(0, 3).toUpperCase();
    }
  };

  const recentActivity = useMemo(() => (data?.recentActivity || [])
    .filter((act: any) => ['IN', 'OUT'].includes(act.type) && (act.inventoryItemId?.name || act.itemName))
    .map((act: any) => {
      const name = act.inventoryItemId?.name || act.itemName;
      const sku = act.inventoryItemId?.SKU || act.itemSKU;
      const desc = sku ? `SKU: ${sku} (${name})` : name;
      const isIn = act.type === 'IN';
      return {
        id: act._id,
        type: getShortType(act.type),
        action: getActionText(act.type, act.quantity),
        desc,
        time: new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date(act.createdAt).toLocaleDateString(),
        color: isIn ? 'text-emerald-700' : 'text-blue-700',
        bg: isIn ? 'bg-emerald-50 border border-emerald-200' : 'bg-blue-50 border border-blue-200'
      };
    }), [data?.recentActivity]);

  const orderTrends = data?.orderTrends || [];
  const mostPurchasedItems = data?.mostPurchasedItems || [];

  const lowStockItems = useMemo(() => (data?.lowStockItems || []).map((item: any) => ({
    product: item.name,
    sku: item.SKU,
    stock: item.quantity,
    threshold: item.reorderThreshold,
    status: item.quantity <= 0 ? 'Critical' : 'Low'
  })), [data?.lowStockItems]);

  if (loading) {
    return <div className="text-foreground">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-primary font-medium text-sm mb-1 uppercase tracking-wider">Welcome back, {data?.user?.firstName || 'User'}</p>
          <h1 className="text-3xl font-bold text-foreground mb-2">Warehouse Overview</h1>
          <p className="text-muted-foreground">Track inventory, manage orders and keep your warehouse running smoothly.</p>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border px-4 py-2 rounded-lg text-sm text-stone-700 shadow-xs">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <span>{today}</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiData.map((kpi, index) => (
          <div 
            key={index} 
            className="bg-card rounded-xl p-4 border border-border relative overflow-hidden flex items-center gap-3.5 hover:border-stone-300 shadow-xs transition-colors"
          >
            {/* Left: Icon Box */}
            <div className="w-12 h-12 rounded-xl bg-surface-muted border border-border flex items-center justify-center shrink-0">
              <kpi.icon className="w-6 h-6" style={{ color: kpi.color }} />
            </div>

            {/* Right: Text Information */}
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-muted-foreground truncate text-center" title={kpi.title}>
                {kpi.title}
              </p>
              <h3 className="text-3xl font-bold text-foreground tracking-tight leading-none mt-1 text-center">
                {kpi.value.toLocaleString()}
              </h3>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Section: Total Orders & Most Purchased Items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Total Orders Line Chart */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Total Orders (Last 30 Days)</h2>
            </div>
            <Link href="/orders" className="text-primary text-sm font-medium hover:underline">View All</Link>
          </div>
          <div className="h-64 w-full">
            {orderTrends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={orderTrends} margin={{ top: 5, right: 12, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" />
                  <XAxis dataKey="date" stroke="#78716C" fontSize={12} tickMargin={10} />
                  <YAxis width={36} stroke="#78716C" fontSize={12} tickMargin={8} allowDecimals={false} />
                  <RechartsTooltip
                    cursor={{ stroke: 'rgba(28, 25, 23, 0.15)', strokeWidth: 1 }}
                    contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6DFD3', color: '#374151', borderRadius: '8px', boxShadow: '0 4px 12px rgba(28,25,23,0.08)' }}
                    itemStyle={{ color: '#374151' }}
                  />
                  <Line type="monotone" dataKey="count" name="Orders" stroke="#D97757" strokeWidth={3} dot={{ r: 3, fill: '#D97757' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                No order data available for the last 30 days
              </div>
            )}
          </div>
        </div>

        {/* Most Purchased Items Bar Plot */}
        <div className="bg-card rounded-xl border border-border p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Most Purchased Items</h2>
            </div>
            <Link href="/inventory" className="text-primary text-sm font-medium hover:underline">Inventory</Link>
          </div>
          <div className="h-64 w-full">
            {mostPurchasedItems.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mostPurchasedItems} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke="#78716C"
                    fontSize={12}
                    tickMargin={10}
                    tickFormatter={(value: string) => (value.length > 14 ? `${value.slice(0, 14)}…` : value)}
                  />
                  <YAxis width={34} stroke="#78716C" fontSize={12} tickMargin={6} allowDecimals={false} />
                  <RechartsTooltip
                    cursor={{ fill: 'rgba(217, 119, 87, 0.08)' }}
                    contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6DFD3', color: '#374151', borderRadius: '8px', boxShadow: '0 4px 12px rgba(28,25,23,0.08)' }}
                    itemStyle={{ color: '#374151' }}
                    formatter={(value) => [value, 'Units Purchased']}
                  />
                  <Bar dataKey="totalQuantity" name="Units Purchased" fill="#D97757" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                No purchase data available
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Low Stock & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Low Stock Items */}
        <div className="lg:col-span-2 bg-card rounded-xl border border-border shadow-xs flex flex-col overflow-hidden">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-500"></div>
              <h2 className="text-lg font-semibold text-foreground">Low Stock Items</h2>
            </div>
          </div>
          <div className="p-0 overflow-auto max-h-[340px] custom-scrollbar relative flex-1">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-surface-muted border-b border-border sticky top-0 z-10">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">SKU</th>
                  <th className="px-5 py-3 font-medium text-right">Current Stock</th>
                  <th className="px-5 py-3 font-medium text-right">Threshold</th>
                  <th className="px-5 py-3 font-medium text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lowStockItems.length > 0 ? lowStockItems.map((item: any) => (
                  <tr key={item.sku} className="hover:bg-surface-muted/60 transition-colors">
                    <td className="px-5 py-4 font-medium text-foreground flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-surface-muted border border-border flex items-center justify-center">
                        <Package className="w-4 h-4 text-muted-foreground" />
                      </div>
                      {item.product}
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">{item.sku}</td>
                    <td className="px-5 py-4 text-right font-medium text-red-600">{item.stock}</td>
                    <td className="px-5 py-4 text-right text-muted-foreground">{item.threshold}</td>
                    <td className="px-5 py-4 text-center"><StatusBadge status={item.status} /></td>
                  </tr>
                )) : <tr><td colSpan={5} className="px-5 py-4 text-center text-muted-foreground">All stocks are healthy</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-card rounded-xl border border-border shadow-xs flex flex-col">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
            </div>
          </div>
          <div className="p-5 space-y-6 overflow-y-auto max-h-[340px] custom-scrollbar">
            {recentActivity.length > 0 ? recentActivity.map((activity: any) => (
              <div key={activity.id} className="flex items-start gap-4">
                <div className={`mt-0.5 shrink-0 min-w-12 h-9 px-2.5 py-1 rounded-lg flex items-center justify-center text-xs font-bold ${activity.bg} ${activity.color}`}>
                  {activity.type}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{activity.action}</p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{activity.desc}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-muted-foreground">{activity.time}</p>
                  <p className="text-[10px] text-stone-400 mt-0.5">{activity.date}</p>
                </div>
              </div>
            )) : <div className="text-sm text-muted-foreground">No recent activity</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
