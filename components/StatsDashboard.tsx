
import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { PreOrder, OrderStatus } from '../types';
import { startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { CreditCard, Wallet, Calendar, PieChart as PieChartIcon, Package, Truck, CheckCircle } from 'lucide-react';

interface StatsDashboardProps {
  orders: PreOrder[];
}

const COLORS = ['#3b82f6', '#f59e0b', '#6366f1', '#10b981', '#94a3b8'];

const StatsDashboard: React.FC<StatsDashboardProps> = ({ orders }) => {
  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    const thisMonthOrders = orders.filter(o => 
      isWithinInterval(new Date(o.paymentDeadline), { start: monthStart, end: monthEnd }) &&
      (o.status === OrderStatus.DEPOSIT_PAID || o.status === OrderStatus.PAYING)
    );

    const totalBudget = orders.reduce((acc, o) => acc + (o.depositAmount ?? 0) + (o.finalAmount ?? 0), 0);
    const totalRemaining = orders.filter(o => o.status === OrderStatus.DEPOSIT_PAID || o.status === OrderStatus.PAYING).reduce((acc, o) => acc + (o.finalAmount ?? 0), 0);
    const monthlySpending = thisMonthOrders.reduce((acc, o) => acc + (o.finalAmount ?? 0), 0);

    const platformDataMap = orders.reduce((acc, o) => {
      acc[o.platform] = (acc[o.platform] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const platformData = Object.entries(platformDataMap).map(([name, value]) => ({ name, value }));

    const statusDataMap = orders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusData = Object.entries(statusDataMap).map(([name, value]) => ({ name, value }));

    return {
      totalBudget,
      totalRemaining,
      monthlySpending,
      platformData,
      statusData,
      thisMonthCount: thisMonthOrders.length
    };
  }, [orders]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case OrderStatus.DEPOSIT_PAID: return '#3b82f6';
      case OrderStatus.PAYING: return '#f59e0b';
      case OrderStatus.FINAL_PAID: return '#6366f1';
      case OrderStatus.SHIPPED: return '#10b981';
      case OrderStatus.COMPLETED: return '#94a3b8';
      default: return '#cbd5e1';
    }
  };

  return (
    <div className="space-y-6 pb-24">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600">
            <Calendar size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">本月待补款</p>
            <p className="text-2xl font-black text-slate-800">¥{stats.monthlySpending.toFixed(2)}</p>
            <p className="text-xs text-slate-500">{stats.thisMonthCount} 笔订单待补</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600">
            <Wallet size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">剩余待付总额</p>
            <p className="text-2xl font-black text-slate-800">¥{stats.totalRemaining.toFixed(2)}</p>
            <p className="text-xs text-slate-500">所有未补款项目</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600">
            <CreditCard size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">有效总值</p>
            <p className="text-2xl font-black text-slate-800">¥{stats.totalBudget.toFixed(2)}</p>
            <p className="text-xs text-slate-500">累计投入成本</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-6">
            <PieChartIcon size={20} className="text-indigo-500" />
            <h3 className="text-lg font-bold text-slate-800">订单平台分布</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.platformData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.platformData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {stats.platformData.map((p, i) => (
              <div key={p.name} className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-slate-500">{p.name}</span>
                <span className="font-bold text-slate-700">{p.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-6">
            <Package size={20} className="text-amber-500" />
            <h3 className="text-lg font-bold text-slate-800">全量订单分布</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.statusData}>
                <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {stats.statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getStatusColor(entry.name)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsDashboard;
