
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, List, BarChart3, Search, Filter, Bell, Info, ChevronDown, ChevronRight, Inbox, Truck, CheckCircle2 } from 'lucide-react';
import { PreOrder, OrderStatus, PaymentTimeType } from './types';
import OrderCard from './components/OrderCard';
import OrderForm from './components/OrderForm';
import StatsDashboard from './components/StatsDashboard';
import DeleteModal from './components/DeleteModal';
import { 
  differenceInHours, 
  differenceInDays, 
  isPast, 
  isSameDay, 
  subDays, 
  subHours, 
  isAfter, 
  isBefore,
  startOfDay
} from 'date-fns';

const App: React.FC = () => {
  const [orders, setOrders] = useState<PreOrder[]>(() => {
    const saved = localStorage.getItem('preorder_keeper_v1.1_data');
    if (saved) return JSON.parse(saved);
    
    // Migration from older versions
    const legacy = localStorage.getItem('preorder_keeper_data') || localStorage.getItem('preorder_keeper_v1.1_data');
    if (legacy) {
      const data = JSON.parse(legacy);
      return data.map((o: any) => {
        let status = o.status;
        if (status === '进行中') status = OrderStatus.DEPOSIT_PAID;
        if (status === '补款中') status = OrderStatus.PAYING;
        if (status === '已完成') status = OrderStatus.COMPLETED;
        
        return {
          ...o,
          status,
          timeType: o.timeType || 'exact',
          exactTime: o.timeType === 'exact' ? o.paymentDeadline : undefined,
          depositAmount: o.depositAmount ?? null,
          finalAmount: o.finalAmount ?? null,
        };
      });
    }
    return [];
  });

  const [activeTab, setActiveTab] = useState<'list' | 'stats'>('list');
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState<PreOrder | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<PreOrder | null>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem('preorder_keeper_v1.1_data', JSON.stringify(orders));
  }, [orders]);

  // Status Auto-Update & Granular Reminders
  useEffect(() => {
    const checkStatusAndRemind = () => {
      const now = new Date();
      const notifiedTriggers = JSON.parse(localStorage.getItem('notified_triggers') || '{}');
      let updatedNotified = { ...notifiedTriggers };
      let hasNewNotifications = false;

      const triggerNotify = (orderId: string, triggerKey: string, title: string, body: string) => {
        const fullKey = `${orderId}_${triggerKey}`;
        if (!updatedNotified[fullKey]) {
          sendNotification(title, body);
          updatedNotified[fullKey] = new Date().toISOString();
          hasNewNotifications = true;
        }
      };

      setOrders(current => {
        let hasChanges = false;
        const nextOrders = current.map(order => {
          if (order.status !== OrderStatus.DEPOSIT_PAID && order.status !== OrderStatus.PAYING) return order;
          
          const deadline = new Date(order.paymentDeadline);
          let isReadyToPay = false;

          if (order.timeType === 'exact') {
            const hoursLeft = differenceInHours(deadline, now);
            const daysLeft = differenceInDays(deadline, now);
            if (daysLeft === 1 || (daysLeft === 0 && !isPast(deadline) && hoursLeft > 1)) triggerNotify(order.id, 'exact_1d', '预售提醒 (提前1天)', `您在 ${order.shopName} 的商品 ${order.itemName} 明天就要补尾款了！`);
            if (hoursLeft === 1 || (hoursLeft === 0 && !isPast(deadline))) triggerNotify(order.id, 'exact_1h', '预售提醒 (提前1小时)', `商品 ${order.itemName} 还有不到 1 小时就要开始补款了！`);
            if (isPast(deadline) || isSameDay(deadline, now)) {
               triggerNotify(order.id, 'exact_now', '补款时间到！', `商品 ${order.itemName} 的补款窗口已开启，请尽快前往平台处理。`);
               isReadyToPay = true;
            }
          } else if (order.timeType === 'month') {
            const daysLeft = differenceInDays(deadline, now);
            if (daysLeft <= 7 && daysLeft > 0) triggerNotify(order.id, 'month_7d', '预售临近 (提前7天)', `商品 ${order.itemName} 预计将在本月 ${order.monthPeriod} 开放补款，请留意。`);
            if (isPast(deadline) || isSameDay(deadline, now)) {
              triggerNotify(order.id, 'month_now', '预估补款期到', `商品 ${order.itemName} 已进入预估补款期，建议查看店铺动态。`);
              isReadyToPay = true;
            }
          } else if (order.timeType === 'range' && order.rangeStart) {
            const start = new Date(order.rangeStart);
            if (differenceInDays(start, now) === 1) triggerNotify(order.id, 'range_start_1d', '区间提醒 (明天开始)', `商品 ${order.itemName} 的补款区间将于明天开启。`);
            if (isPast(start) || isSameDay(start, now)) {
              triggerNotify(order.id, 'range_start_now', '区间已开启', `商品 ${order.itemName} 现已进入补款区间。`);
              isReadyToPay = true;
            }
            if (order.rangeEnd && differenceInDays(new Date(order.rangeEnd), now) === 2) triggerNotify(order.id, 'range_end_2d', '区间即将结束 (剩2天)', `注意！商品 ${order.itemName} 的补款区间还有 2 天就要关闭了，请检查是否已补款。`);
          }

          if (order.timeType === 'undetermined' && now.getDate() === 1 && now.getHours() === 10) {
            triggerNotify(order.id, `undeter_monthly_${now.getMonth()}`, '待通知订单自查', `本月已开始，请检查商品 ${order.itemName} 是否有新的补款通知。`);
          }

          if (isReadyToPay && order.status === OrderStatus.DEPOSIT_PAID) {
            hasChanges = true;
            return { ...order, status: OrderStatus.PAYING };
          }
          return order;
        });

        return hasChanges ? nextOrders : current;
      });

      if (hasNewNotifications) localStorage.setItem('notified_triggers', JSON.stringify(updatedNotified));
    };

    const timer = setInterval(checkStatusAndRemind, 60000);
    checkStatusAndRemind();
    return () => clearInterval(timer);
  }, []);

  const sendNotification = (title: string, body: string) => {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  };

  const groupedOrders = useMemo(() => {
    let base = [...orders];
    if (filter !== 'all') base = base.filter(o => o.status === filter);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      base = base.filter(o => o.itemName.toLowerCase().includes(q) || o.shopName.toLowerCase().includes(q));
    }

    const sortFn = (a: PreOrder, b: PreOrder) => new Date(a.paymentDeadline).getTime() - new Date(b.paymentDeadline).getTime();

    const sections = {
      toProcess: base.filter(o => o.status === OrderStatus.DEPOSIT_PAID || o.status === OrderStatus.PAYING).sort(sortFn),
      toReceive: base.filter(o => o.status === OrderStatus.FINAL_PAID || o.status === OrderStatus.SHIPPED).sort(sortFn),
      completed: base.filter(o => o.status === OrderStatus.COMPLETED).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    };

    return sections;
  }, [orders, filter, searchQuery]);

  const handleSaveOrder = (orderData: Partial<PreOrder>) => {
    if (editingOrder) {
      setOrders(current => current.map(o => o.id === editingOrder.id ? { ...o, ...orderData } as PreOrder : o));
      setEditingOrder(null);
    } else {
      const newOrder: PreOrder = {
        id: Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        status: OrderStatus.DEPOSIT_PAID,
        itemName: orderData.itemName!,
        shopName: orderData.shopName!,
        paymentDeadline: orderData.paymentDeadline!,
        timeType: orderData.timeType || 'exact',
        exactTime: orderData.exactTime,
        monthYear: orderData.monthYear,
        monthValue: orderData.monthValue,
        monthPeriod: orderData.monthPeriod,
        rangeStart: orderData.rangeStart,
        rangeEnd: orderData.rangeEnd,
        depositAmount: orderData.depositAmount ?? null,
        finalAmount: orderData.finalAmount ?? null,
        platform: orderData.platform!,
        remarks: orderData.remarks,
      };
      setOrders([newOrder, ...orders]);
    }
    setShowForm(false);
  };

  const confirmDeleteOrder = () => {
    if (!orderToDelete) return;
    const id = orderToDelete.id;
    const notified = JSON.parse(localStorage.getItem('notified_triggers') || '{}');
    const filteredNotified = Object.keys(notified).filter(key => !key.startsWith(id)).reduce((obj, key) => ({ ...obj, [key]: notified[key] }), {});
    localStorage.setItem('notified_triggers', JSON.stringify(filteredNotified));
    setOrders(current => current.filter(o => o.id !== id));
    setOrderToDelete(null);
  };

  const handleUpdateStatus = (id: string, nextStatus: OrderStatus) => {
    setOrders(current => current.map(o => o.id === id ? { ...o, status: nextStatus } : o));
  };

  const requestNotificationPermission = () => {
    if ("Notification" in window) Notification.requestPermission();
  };

  const renderSection = (title: string, icon: React.ReactNode, count: number, orders: PreOrder[], index: string) => {
    if (orders.length === 0 && searchQuery) return null; 
    if (orders.length === 0 && filter !== 'all') return null;

    return (
      <div key={index} className="space-y-4">
        <div className="flex items-center justify-between px-2 pt-4">
          <div className="flex items-center gap-2">
             <span className="p-1.5 bg-slate-100 rounded-lg text-slate-500">{icon}</span>
             <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
               {index === '1' ? '1️⃣' : index === '2' ? '2️⃣' : '3️⃣'} {title}
               <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-[10px]">{count}</span>
             </h2>
          </div>
          <div className="h-px flex-1 bg-slate-100 mx-4 hidden md:block"></div>
        </div>
        <div className="grid grid-cols-1 gap-1">
          {orders.map(order => (
            <OrderCard 
              key={order.id} 
              order={order} 
              onUpdateStatus={handleUpdateStatus}
              onDelete={setOrderToDelete}
              onEdit={(o) => {
                setEditingOrder(o);
                setShowForm(true);
              }}
            />
          ))}
          {orders.length === 0 && (
             <div className="py-8 border-2 border-dashed border-slate-100 rounded-2xl flex items-center justify-center text-slate-300 text-sm italic">
               暂无此类订单
             </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto min-h-screen flex flex-col px-4 pt-8 md:px-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            吃谷管家 
            <span className="text-blue-600">V1.2</span>
          </h1>
          <p className="text-slate-500 font-medium">高效管理补款</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-slate-200/50 rounded-2xl flex">
            <button 
              onClick={() => setActiveTab('list')}
              className={`flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <List size={18} /> 订单列表
            </button>
            <button 
              onClick={() => setActiveTab('stats')}
              className={`flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'stats' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <BarChart3 size={18} /> 统计汇总
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeTab === 'list' ? (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder="搜索商品或店铺..."
                  className="w-full pl-11 pr-4 py-3 bg-white border border-slate-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
                {(['all', ...Object.values(OrderStatus)] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${filter === f ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-100'}`}
                  >
                    {f === 'all' ? '全部' : f}
                  </button>
                ))}
              </div>
            </div>

            <div className="pb-24 space-y-8">
              {renderSection('待处理', <Inbox size={16} />, groupedOrders.toProcess.length, groupedOrders.toProcess, '1')}
              {renderSection('待收货', <Truck size={16} />, groupedOrders.toReceive.length, groupedOrders.toReceive, '2')}
              {renderSection('已完成', <CheckCircle2 size={16} />, groupedOrders.completed.length, groupedOrders.completed, '3')}
            </div>
          </div>
        ) : (
          <StatsDashboard orders={orders} />
        )}
      </main>

      <button 
        onClick={() => {
          setEditingOrder(null);
          setShowForm(true);
        }}
        className="fixed bottom-8 right-8 w-16 h-16 bg-blue-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 hover:rotate-90 active:scale-95 transition-all z-40"
      >
        <Plus size={32} />
      </button>

      {showForm && (
        <OrderForm 
          initialData={editingOrder}
          onSave={handleSaveOrder} 
          onClose={() => {
            setShowForm(false);
            setEditingOrder(null);
          }} 
        />
      )}

      {orderToDelete && (
        <DeleteModal 
          itemName={orderToDelete.itemName}
          onConfirm={confirmDeleteOrder}
          onCancel={() => setOrderToDelete(null)}
        />
      )}

      <footer className="mt-auto py-8 border-t border-slate-100 flex flex-col items-center gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-1">
          <Info size={12} />
          您的数据安全保存在本地浏览器中
        </div>
        <div className="font-medium tracking-widest uppercase">Pre-order Keeper V1.2 Pro</div>
      </footer>
    </div>
  );
};

export default App;
