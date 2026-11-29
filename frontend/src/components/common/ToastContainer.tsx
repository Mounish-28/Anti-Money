import React from 'react';
import { useToast, ToastType } from '../../contexts/ToastContext';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const toastIcons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
  error: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />,
  warning: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
  info: <Info className="w-5 h-5 text-blue-400 shrink-0" />,
};

const toastBorderStyles: Record<ToastType, string> = {
  success: 'border-emerald-700/80 bg-slate-900/95 text-emerald-300 shadow-emerald-950/50',
  error: 'border-rose-700/80 bg-slate-900/95 text-rose-300 shadow-rose-950/50',
  warning: 'border-amber-700/80 bg-slate-900/95 text-amber-300 shadow-amber-950/50',
  info: 'border-blue-700/80 bg-slate-900/95 text-blue-300 shadow-blue-950/50',
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-md w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border backdrop-blur-xl shadow-2xl transition-all animate-in slide-in-from-bottom-5 duration-300 ${toastBorderStyles[toast.type]}`}
        >
          {toastIcons[toast.type]}
          <div className="flex-1 text-xs">
            <h4 className="font-bold text-white text-sm">{toast.title}</h4>
            {toast.message && <p className="text-slate-300 mt-0.5">{toast.message}</p>}
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-slate-400 hover:text-white transition-colors p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
