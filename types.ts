
export enum Platform {
  TAOBAO = '淘宝',
  JD = '京东',
  WEIDIAN = '微店',
  BILIBILI = '哔哩哔哩',
  XIANYU = '闲鱼',
  OTHER = '其他'
}

export enum OrderStatus {
  DEPOSIT_PAID = '已付定金',
  PAYING = '补款中',
  FINAL_PAID = '已补尾款',
  SHIPPED = '已发货',
  COMPLETED = '已完成'
}

export type PaymentTimeType = 'exact' | 'month' | 'range' | 'undetermined';
export type MonthPeriod = 'early' | 'mid' | 'late' | 'full';

export interface PreOrder {
  id: string;
  itemName: string;
  shopName: string;
  paymentDeadline: string; // ISO String for sorting/reminders
  
  // V1.1 Extended Time Fields
  timeType: PaymentTimeType;
  exactTime?: string; // ISO String
  monthYear?: number;
  monthValue?: number;
  monthPeriod?: MonthPeriod;
  rangeStart?: string; // ISO String
  rangeEnd?: string; // ISO String
  
  depositAmount: number | null;
  finalAmount: number | null;
  platform: Platform;
  remarks?: string;
  status: OrderStatus;
  createdAt: string;
}

export interface Statistics {
  totalExpectedThisMonth: number;
  platformDistribution: { name: string; value: number }[];
  statusCount: Record<OrderStatus, number>;
}
