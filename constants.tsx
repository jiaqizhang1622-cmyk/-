
import React from 'react';
import { 
  ShoppingBag, 
  CreditCard, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  CalendarDays, 
  Hash, 
  ArrowRightLeft, 
  HelpCircle, 
  AlertTriangle,
  Package,
  Truck,
  Wallet,
  XCircle
} from 'lucide-react';
import { OrderStatus, PaymentTimeType, MonthPeriod } from './types';

export const PLATFORMS = ['淘宝', '京东', '微店', '哔哩哔哩', '闲鱼', '其他'];

export const STATUS_COLORS = {
  [OrderStatus.DEPOSIT_PAID]: 'bg-blue-100 text-blue-700 border-blue-200',
  [OrderStatus.PAYING]: 'bg-amber-100 text-amber-700 border-amber-200 animate-pulse',
  [OrderStatus.FINAL_PAID]: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  [OrderStatus.SHIPPED]: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  [OrderStatus.COMPLETED]: 'bg-slate-100 text-slate-500 border-slate-200',
};

export const STATUS_ICONS = {
  [OrderStatus.DEPOSIT_PAID]: <Wallet className="w-4 h-4" />,
  [OrderStatus.PAYING]: <AlertCircle className="w-4 h-4" />,
  [OrderStatus.FINAL_PAID]: <Package className="w-4 h-4" />,
  [OrderStatus.SHIPPED]: <Truck className="w-4 h-4" />,
  [OrderStatus.COMPLETED]: <CheckCircle className="w-4 h-4" />,
};

// V1.1 Granular Time States
export const TIME_STATES = {
  PLENTIFUL: {
    label: '时间充裕',
    color: 'border-emerald-500 bg-emerald-50 text-emerald-700',
    icon: <Clock className="w-3 h-3" />
  },
  APPROACHING: {
    label: '预估期临近',
    color: 'border-amber-400 bg-amber-50 text-amber-700',
    icon: <AlertTriangle className="w-3 h-3" />
  },
  RANGE_STARTED: {
    label: '时间区间已开始',
    color: 'border-orange-500 bg-orange-50 text-orange-700',
    icon: <ArrowRightLeft className="w-3 h-3" />
  },
  LIKELY_OPEN: {
    label: '可能已开放补款',
    color: 'border-rose-500 bg-rose-50 text-rose-700',
    icon: <AlertCircle className="w-3 h-3" />
  },
  UNDETERMINED: {
    label: '未确定',
    color: 'border-slate-300 bg-slate-50 text-slate-500',
    icon: <HelpCircle className="w-3 h-3" />
  }
};

export const TIME_TYPE_LABELS: Record<PaymentTimeType, { label: string; icon: React.ReactNode }> = {
  exact: { label: '精确时间', icon: <Hash size={14} /> },
  month: { label: '月份时间', icon: <CalendarDays size={14} /> },
  range: { label: '时间区间', icon: <ArrowRightLeft size={14} /> },
  undetermined: { label: '未确定', icon: <HelpCircle size={14} /> },
};

export const MONTH_PERIOD_LABELS: Record<MonthPeriod, string> = {
  early: '月初 (1-10号)',
  mid: '月中 (11-20号)',
  late: '月末 (21-31号)',
  full: '整月'
};

export const MONTH_PERIOD_DISPLAY: Record<MonthPeriod, string> = {
  early: '月初',
  mid: '月中',
  late: '月末',
  full: '内'
};
