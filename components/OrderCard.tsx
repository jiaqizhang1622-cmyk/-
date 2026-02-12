
import React from 'react';
import { format, differenceInDays, formatDistanceToNow, isToday, isPast } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { PreOrder, OrderStatus } from '../types';
import { STATUS_COLORS, STATUS_ICONS, TIME_STATES, MONTH_PERIOD_DISPLAY } from '../constants';
import { Calendar, Store, Tag, Check, Trash2, Edit2, AlertTriangle, ArrowRight, Truck, Package, RotateCcw, CheckCircle } from 'lucide-react';

interface OrderCardProps {
  order: PreOrder;
  onUpdateStatus: (id: string, nextStatus: OrderStatus) => void;
  onDelete: (order: PreOrder) => void;
  onEdit: (order: PreOrder) => void;
}

const OrderCard: React.FC<OrderCardProps> = ({ order, onUpdateStatus, onDelete, onEdit }) => {
  const isCompleted = order.status === OrderStatus.COMPLETED;
  const isDone = isCompleted;
  const now = new Date();
  const deadline = new Date(order.paymentDeadline);
  
  const getTimeState = () => {
    if (order.status !== OrderStatus.DEPOSIT_PAID && order.status !== OrderStatus.PAYING) return null;
    if (order.timeType === 'undetermined') return TIME_STATES.UNDETERMINED;

    const daysLeft = differenceInDays(deadline, now);
    
    if (isPast(deadline) || isToday(deadline)) {
      return TIME_STATES.LIKELY_OPEN;
    }

    if (order.timeType === 'range' && order.rangeStart) {
      const rangeStart = new Date(order.rangeStart);
      if (isPast(rangeStart) || isToday(rangeStart)) {
        return TIME_STATES.RANGE_STARTED;
      }
    }

    if (daysLeft <= 7) return TIME_STATES.APPROACHING;
    
    return TIME_STATES.PLENTIFUL;
  };

  const timeState = getTimeState();
  
  const getBorderColor = () => {
    if (isCompleted) return 'border-slate-200 bg-white';
    if (order.status === OrderStatus.FINAL_PAID) return 'border-indigo-400 bg-indigo-50/30';
    if (order.status === OrderStatus.SHIPPED) return 'border-emerald-400 bg-emerald-50/30';
    return timeState?.color || 'border-slate-200 bg-white';
  };

  const renderDeadlineText = () => {
    switch (order.timeType) {
      case 'exact':
        return format(deadline, 'yyyy-MM-dd HH:mm', { locale: zhCN });
      case 'month':
        return `≈ ${order.monthYear}年${order.monthValue}月${MONTH_PERIOD_DISPLAY[order.monthPeriod || 'full']}`;
      case 'range':
        const start = order.rangeStart ? format(new Date(order.rangeStart), 'MM-dd') : '?';
        const end = order.rangeEnd ? format(new Date(order.rangeEnd), 'MM-dd') : '?';
        return `区间: ${start} 至 ${end}`;
      case 'undetermined':
        return '待商家通知';
      default:
        return format(deadline, 'yyyy-MM-dd HH:mm');
    }
  };

  const renderTypeLabel = () => {
    const baseClasses = "bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1";
    switch (order.timeType) {
      case 'exact':
        return <span className={baseClasses}>[精确补款]</span>;
      case 'month':
        return <span className={baseClasses}>[预计{order.monthValue}月{MONTH_PERIOD_DISPLAY[order.monthPeriod || 'full']}]</span>;
      case 'range':
        const start = order.rangeStart ? format(new Date(order.rangeStart), 'MM.dd') : '?';
        const end = order.rangeEnd ? format(new Date(order.rangeEnd), 'MM.dd') : '?';
        return <span className={baseClasses}>[补款区间 {start}-{end}]</span>;
      case 'undetermined':
        return <span className={baseClasses}>[待商家通知]</span>;
      default:
        return null;
    }
  };

  const getNextStatusAction = () => {
    switch (order.status) {
      case OrderStatus.DEPOSIT_PAID:
      case OrderStatus.PAYING:
        return { 
          label: '已补尾款', 
          status: OrderStatus.FINAL_PAID, 
          icon: <Check size={16} />,
          className: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100'
        };
      case OrderStatus.FINAL_PAID:
        return { 
          label: '已发货', 
          status: OrderStatus.SHIPPED, 
          icon: <Truck size={16} />,
          className: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100'
        };
      case OrderStatus.SHIPPED:
        return { 
          label: '确认签收', 
          status: OrderStatus.COMPLETED, 
          icon: <CheckCircle size={16} />,
          className: 'bg-slate-700 hover:bg-slate-800 text-white shadow-slate-100'
        };
      case OrderStatus.COMPLETED:
        return { 
          label: '重启订单', 
          status: OrderStatus.DEPOSIT_PAID, 
          icon: <RotateCcw size={16} />,
          className: 'bg-slate-200 text-slate-600 hover:bg-slate-300 shadow-none'
        };
      default:
        return null;
    }
  };

  const nextAction = getNextStatusAction();
  const deposit = order.depositAmount ?? 0;
  const final = order.finalAmount ?? 0;

  return (
    <div className={`relative group p-5 rounded-2xl border-l-[6px] shadow-sm transition-all hover:shadow-md mb-4 ${getBorderColor()} ${isDone ? 'opacity-70 grayscale' : ''}`}>
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          {renderTypeLabel()}
          
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${STATUS_COLORS[order.status]}`}>
            {STATUS_ICONS[order.status]}
            {order.status}
          </span>
          {timeState && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 bg-white border border-current opacity-90`}>
              {timeState.icon}
              {timeState.label}
            </span>
          )}
          <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1 border border-slate-200">
            <Tag size={10} />
            {order.platform}
          </span>
        </div>
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onEdit(order)} className="p-1.5 hover:bg-white/50 rounded-lg text-slate-400 hover:text-blue-500 transition-colors">
            <Edit2 size={16} />
          </button>
          <button onClick={() => onDelete(order)} className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-500 transition-colors">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <h3 className={`text-lg font-bold text-slate-800 mb-1 ${isDone ? 'line-through opacity-60' : ''}`}>
        {order.itemName}
      </h3>
      
      <div className="flex items-center gap-2 text-sm text-slate-500 mb-4">
        <Store size={14} className="flex-shrink-0" />
        <span className="truncate">{order.shopName}</span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">
            {order.status === OrderStatus.DEPOSIT_PAID || order.status === OrderStatus.PAYING ? '补款时间' : '补款信息'}
          </span>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Calendar size={14} className="text-blue-500" />
            <span className="whitespace-nowrap">{renderDeadlineText()}</span>
          </div>
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">
            {order.status === OrderStatus.DEPOSIT_PAID || order.status === OrderStatus.PAYING ? '倒计时' : '当前状态'}
          </span>
          <div className={`text-sm font-bold flex items-center gap-1 ${isDone ? 'text-slate-400' : (order.timeType === 'undetermined' ? 'text-slate-500' : timeState === TIME_STATES.LIKELY_OPEN ? 'text-rose-600' : 'text-slate-700')}`}>
             {isCompleted ? '已签收' : 
              order.status === OrderStatus.FINAL_PAID ? '待发货' :
              order.status === OrderStatus.SHIPPED ? '已发货' :
              order.timeType === 'undetermined' ? <><AlertTriangle size={12} /> 待通知</> :
              formatDistanceToNow(deadline, { locale: zhCN, addSuffix: true })}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-100/50">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-medium">总预算</span>
            <span className="text-base font-bold text-slate-800">¥{(deposit + final).toFixed(2)}</span>
          </div>
          <div className="w-px h-6 bg-slate-200" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-medium">待付尾款</span>
            <span className={`text-base font-bold ${order.status === OrderStatus.DEPOSIT_PAID || order.status === OrderStatus.PAYING ? 'text-rose-500' : 'text-slate-300'}`}>
              ¥{final.toFixed(2)}
            </span>
          </div>
        </div>

        {nextAction && (
          <button 
            onClick={() => onUpdateStatus(order.id, nextAction.status)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-sm active:scale-95 ${nextAction.className}`}
          >
            {nextAction.icon}
            {nextAction.label}
          </button>
        )}
      </div>

      {order.remarks && (
        <div className="mt-3 p-2 bg-slate-50/50 rounded-lg text-xs text-slate-500 italic">
          备注: {order.remarks}
        </div>
      )}
    </div>
  );
};

export default OrderCard;
