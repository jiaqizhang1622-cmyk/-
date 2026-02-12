
import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface DeleteModalProps {
  itemName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const DeleteModal: React.FC<DeleteModalProps> = ({ itemName, onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center">
              <AlertTriangle size={24} />
            </div>
            <button onClick={onCancel} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
              <X size={20} />
            </button>
          </div>
          
          <h2 className="text-xl font-bold text-slate-900 mb-2">删除订单？</h2>
          <p className="text-slate-500 text-sm leading-relaxed">
            删除后将无法恢复，是否确认删除<span className="font-bold text-slate-800">「{itemName}」</span>？
          </p>
        </div>
        
        <div className="p-4 bg-slate-50 flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 px-4 bg-white border border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-100 transition-all active:scale-95"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 px-4 bg-rose-600 text-white font-bold rounded-2xl hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all active:scale-95"
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteModal;
