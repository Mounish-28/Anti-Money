import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  change?: number;
  trend?: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
  variant?: 'default' | 'danger' | 'warning' | 'success' | 'primary';
  description?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subValue,
  change,
  trend = 'neutral',
  icon,
  variant = 'default',
  description,
}) => {
  const borderVariants = {
    default: 'border-slate-800/80 hover:border-slate-700 bg-slate-900/70',
    danger: 'border-rose-900/60 hover:border-rose-700 bg-rose-950/20',
    warning: 'border-amber-900/60 hover:border-amber-700 bg-amber-950/20',
    success: 'border-emerald-900/60 hover:border-emerald-700 bg-emerald-950/20',
    primary: 'border-blue-900/60 hover:border-blue-700 bg-blue-950/20',
  };

  const iconBgVariants = {
    default: 'bg-slate-800 text-slate-300',
    danger: 'bg-rose-950/80 text-rose-400 border border-rose-800/50',
    warning: 'bg-amber-950/80 text-amber-400 border border-amber-800/50',
    success: 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/50',
    primary: 'bg-blue-950/80 text-blue-400 border border-blue-800/50',
  };

  return (
    <div
      className={`rounded-xl p-5 border backdrop-blur-md transition-all duration-200 shadow-lg ${borderVariants[variant]}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
        <div className={`p-2.5 rounded-lg ${iconBgVariants[variant]}`}>{icon}</div>
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <h3 className="text-2xl font-bold tracking-tight text-white font-mono">{value}</h3>
        {subValue && <span className="text-xs font-medium text-slate-400">{subValue}</span>}
      </div>

      {(change !== undefined || description) && (
        <div className="mt-3 flex items-center text-xs">
          {change !== undefined && (
            <span
              className={`inline-flex items-center font-medium mr-2 px-1.5 py-0.5 rounded ${
                trend === 'up'
                  ? 'text-rose-400 bg-rose-950/50'
                  : trend === 'down'
                  ? 'text-emerald-400 bg-emerald-950/50'
                  : 'text-slate-400 bg-slate-800'
              }`}
            >
              {trend === 'up' && <TrendingUp className="w-3 h-3 mr-1" />}
              {trend === 'down' && <TrendingDown className="w-3 h-3 mr-1" />}
              {trend === 'neutral' && <Minus className="w-3 h-3 mr-1" />}
              {change > 0 ? `+${change}%` : `${change}%`}
            </span>
          )}
          {description && <span className="text-slate-400 truncate">{description}</span>}
        </div>
      )}
    </div>
  );
};
