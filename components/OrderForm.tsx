
import React, { useState, useEffect } from 'react';
import { X, Sparkles, Loader2, Calendar } from 'lucide-react';
import { PreOrder, Platform, OrderStatus, PaymentTimeType, MonthPeriod } from '../types';
import { PLATFORMS, TIME_TYPE_LABELS, MONTH_PERIOD_LABELS } from '../constants';
import { extractOrderFromText } from '../services/geminiService';
import { setYear, setMonth, setDate, setHours, setMinutes, setSeconds, setMilliseconds } from 'date-fns';

interface OrderFormProps {
  initialData?: PreOrder | null;
  onSave: (order: Partial<PreOrder>) => void;
  onClose: () => void;
}

const OrderForm: React.FC<OrderFormProps> = ({ initialData, onSave, onClose }) => {
  const [formData, setFormData] = useState<Partial<PreOrder>>({
    itemName: '',
    shopName: '',
    paymentDeadline: '',
    timeType: 'exact',
    depositAmount: null,
    finalAmount: null,
    platform: Platform.TAOBAO,
    remarks: '',
    status: OrderStatus.DEPOSIT_PAID,
    monthYear: new Date().getFullYear(),
    monthValue: new Date().getMonth() + 1,
    monthPeriod: 'mid',
    ...initialData
  });

  const [depositInput, setDepositInput] = useState<string>(
    initialData?.depositAmount !== null && initialData?.depositAmount !== undefined 
      ? initialData.depositAmount.toString() 
      : ''
  );
  const [finalInput, setFinalInput] = useState<string>(
    initialData?.finalAmount !== null && initialData?.finalAmount !== undefined 
      ? initialData.finalAmount.toString() 
      : ''
  );

  const [aiText, setAiText] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Sync paymentDeadline based on type rules (V1.1 Upgrade)
  useEffect(() => {
    let newDeadline = '';
    const now = new Date();

    if (formData.timeType === 'exact' && formData.exactTime) {
      newDeadline = formData.exactTime;
    } else if (formData.timeType === 'month') {
      // Create a deterministic date by clearing time units smaller than minutes
      let d = setYear(now, formData.monthYear || now.getFullYear());
      d = setMonth(d, (formData.monthValue || 1) - 1);
      
      let day = 15;
      if (formData.monthPeriod === 'early') day = 5;
      else if (formData.monthPeriod === 'mid') day = 15;
      else if (formData.monthPeriod === 'late') day = 25;
      else if (formData.monthPeriod === 'full') day = 15;
      
      d = setDate(d, day);
      d = setHours(d, 10);
      d = setMinutes(d, 0);
      d = setSeconds(d, 0);
      d = setMilliseconds(d, 0);
      newDeadline = d.toISOString();
    } else if (formData.timeType === 'range' && formData.rangeStart) {
      newDeadline = formData.rangeStart;
    } else if (formData.timeType === 'undetermined') {
      // Use a fixed future date for undetermined
      newDeadline = new Date(now.getFullYear() + 10, 0, 1).toISOString();
    }

    // Only update if the value has actually changed to prevent loops
    if (newDeadline && newDeadline !== formData.paymentDeadline) {
      setFormData(prev => ({ ...prev, paymentDeadline: newDeadline }));
    }
  }, [
    formData.timeType, 
    formData.exactTime, 
    formData.monthYear, 
    formData.monthValue, 
    formData.monthPeriod, 
    formData.rangeStart
  ]);

  const handleAiExtract = async () => {
    if (!aiText.trim()) return;
    setIsAiLoading(true);
    const extracted = await extractOrderFromText(aiText);
    if (extracted) {
      const paymentDate = extracted.paymentDate ? `${extracted.paymentDate}T10:00:00` : undefined;
      setFormData(prev => ({
        ...prev,
        itemName: extracted.itemName || prev.itemName,
        shopName: extracted.shopName || prev.shopName,
        timeType: 'exact',
        exactTime: paymentDate || prev.exactTime,
        platform: (extracted.platform as Platform) || prev.platform
      }));
      
      if (extracted.depositAmount !== undefined) {
        setDepositInput(extracted.depositAmount.toString());
      }
      if (extracted.finalAmount !== undefined) {
        setFinalInput(extracted.finalAmount.toString());
      }
    }
    setIsAiLoading(false);
  };

  const validateAndCleanInput = (value: string): string => {
    let clean = value.replace(/[^0-9.]/g, '');
    const dots = clean.split('.');
    if (dots.length > 2) {
      clean = dots[0] + '.' + dots.slice(1).join('');
    }
    if (clean.startsWith('.')) {
      clean = '0' + clean;
    }
    if (clean.length > 1 && clean.startsWith('0') && clean[1] !== '.') {
      clean = clean.replace(/^0+/, '');
    }
    const parts = clean.split('.');
    if (parts[1] && parts[1].length > 2) {
      clean = parts[0] + '.' + parts[1].substring(0, 2);
    }
    return clean;
  };

  const handleAmountChange = (field: 'deposit' | 'final', value: string) => {
    const cleaned = validateAndCleanInput(value);
    if (field === 'deposit') setDepositInput(cleaned);
    else setFinalInput(cleaned);
  };

  const handleAmountBlur = (field: 'deposit' | 'final') => {
    const value = field === 'deposit' ? depositInput : finalInput;
    if (value === '' || value === '.') {
      if (field === 'deposit') setDepositInput('');
      else setFinalInput('');
      return;
    }
    const num = parseFloat(value);
    if (!isNaN(num)) {
      const formatted = num.toFixed(2);
      if (field === 'deposit') setDepositInput(formatted);
      else setFinalInput(formatted);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.itemName || !formData.shopName) {
      alert("请填写物品名称和店铺名称");
      return;
    }
    const finalDeposit = depositInput === '' ? null : parseFloat(depositInput);
    const finalFinal = finalInput === '' ? null : parseFloat(finalInput);
    onSave({
      ...formData,
      depositAmount: isNaN(finalDeposit as number) ? null : finalDeposit,
      finalAmount: isNaN(finalFinal as number) ? null : finalFinal
    });
  };

  const amountInputClasses = "w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-xl font-bold text-slate-800">{initialData ? '编辑预售' : '记录新预售'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {!initialData && (
            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100">
              <label className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-2 block flex items-center gap-2">
                <Sparkles size={14} /> AI 智能录入
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiText}
                  onChange={(e) => setAiText(e.target.value)}
                  placeholder="粘贴订单文字信息，自动提取字段..."
                  className="flex-1 px-3 py-2 rounded-xl text-sm border-none bg-white focus:ring-2 focus:ring-blue-500 shadow-sm"
                />
                <button 
                  onClick={handleAiExtract}
                  disabled={isAiLoading || !aiText}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold flex items-center gap-2 disabled:bg-blue-300 transition-colors"
                >
                  {isAiLoading ? <Loader2 size={16} className="animate-spin" /> : '提取'}
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">物品名称 *</label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  value={formData.itemName}
                  onChange={e => setFormData({...formData, itemName: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">店铺名称 *</label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  value={formData.shopName}
                  onChange={e => setFormData({...formData, shopName: e.target.value})}
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">补款时间类型 *</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
                {(Object.keys(TIME_TYPE_LABELS) as PaymentTimeType[]).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFormData({...formData, timeType: type})}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all gap-1 ${
                      formData.timeType === type 
                      ? 'border-blue-600 bg-blue-50 text-blue-600 shadow-sm' 
                      : 'border-white bg-white text-slate-400 hover:border-slate-200'
                    }`}
                  >
                    {TIME_TYPE_LABELS[type].icon}
                    <span className="text-xs font-bold">{TIME_TYPE_LABELS[type].label}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {formData.timeType === 'exact' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">精确补款日期及时间</label>
                    <input
                      type="datetime-local"
                      required
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white"
                      value={formData.exactTime ? formData.exactTime.substring(0, 16) : ''}
                      onChange={e => setFormData({...formData, exactTime: new Date(e.target.value).toISOString()})}
                    />
                  </div>
                )}

                {formData.timeType === 'month' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">年份</label>
                        <select 
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white"
                          value={formData.monthYear}
                          onChange={e => setFormData({...formData, monthYear: parseInt(e.target.value)})}
                        >
                          {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}年</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">月份</label>
                        <select 
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white"
                          value={formData.monthValue}
                          onChange={e => setFormData({...formData, monthValue: parseInt(e.target.value)})}
                        >
                          {Array.from({length: 12}).map((_, i) => <option key={i+1} value={i+1}>{i+1}月</option>)}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">大概时间段</label>
                      <div className="grid grid-cols-2 gap-2">
                        {(Object.keys(MONTH_PERIOD_LABELS) as MonthPeriod[]).map(p => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setFormData({...formData, monthPeriod: p})}
                            className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all ${
                              formData.monthPeriod === p ? 'bg-slate-800 text-white' : 'bg-white text-slate-600'
                            }`}
                          >
                            {MONTH_PERIOD_LABELS[p]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {formData.timeType === 'range' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">开始日期</label>
                      <input
                        type="date"
                        required
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white"
                        value={formData.rangeStart ? formData.rangeStart.substring(0, 10) : ''}
                        onChange={e => setFormData({...formData, rangeStart: new Date(e.target.value).toISOString()})}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">截止日期</label>
                      <input
                        type="date"
                        required
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white"
                        value={formData.rangeEnd ? formData.rangeEnd.substring(0, 10) : ''}
                        onChange={e => setFormData({...formData, rangeEnd: new Date(e.target.value).toISOString()})}
                      />
                    </div>
                  </div>
                )}

                {formData.timeType === 'undetermined' && (
                  <div className="flex items-start gap-2 text-xs text-amber-600 bg-amber-50 p-3 rounded-xl border border-amber-100">
                    <Calendar size={14} className="mt-0.5 shrink-0" />
                    <p>标记为“待通知”，每月初将提醒您检查该订单是否有新进展。</p>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">购买平台</label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white font-medium focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  value={formData.platform}
                  onChange={e => setFormData({...formData, platform: e.target.value as Platform})}
                >
                  {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">定金 (¥)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className={amountInputClasses}
                  value={depositInput}
                  onChange={e => handleAmountChange('deposit', e.target.value)}
                  onBlur={() => handleAmountBlur('deposit')}
                  placeholder="未填写"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">尾款金额 (¥)</label>
              <input
                type="text"
                inputMode="decimal"
                className={amountInputClasses}
                value={finalInput}
                onChange={e => handleAmountChange('final', e.target.value)}
                onBlur={() => handleAmountBlur('final')}
                placeholder="未填写"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">备注 / 暗号</label>
              <textarea
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none h-20"
                value={formData.remarks}
                onChange={e => setFormData({...formData, remarks: e.target.value})}
              />
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-lg shadow-lg shadow-blue-100 transition-all active:scale-[0.98]"
            >
              {initialData ? '保存修改' : '立即记录'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default OrderForm;
