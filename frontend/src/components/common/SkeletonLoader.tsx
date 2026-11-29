import React from 'react';

export const CardSkeleton: React.FC<{ count?: number; className?: string }> = ({
  count = 1,
  className = '',
}) => {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`p-5 rounded-2xl border border-slate-800 bg-slate-900/60 animate-pulse space-y-3 ${className}`}
        >
          <div className="flex items-center justify-between">
            <div className="h-4 bg-slate-800 rounded w-1/3"></div>
            <div className="w-8 h-8 rounded-xl bg-slate-800"></div>
          </div>
          <div className="h-7 bg-slate-800 rounded w-1/2"></div>
          <div className="h-3 bg-slate-800/60 rounded w-3/4"></div>
        </div>
      ))}
    </>
  );
};

export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({
  rows = 5,
  columns = 6,
}) => {
  return (
    <div className="w-full rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden animate-pulse">
      <div className="p-4 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between">
        <div className="h-5 bg-slate-800 rounded w-1/4"></div>
        <div className="h-8 bg-slate-800 rounded w-32"></div>
      </div>
      <div className="p-4 space-y-3">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="flex items-center gap-4 py-2 border-b border-slate-800/40">
            {Array.from({ length: columns }).map((_, cIdx) => (
              <div
                key={cIdx}
                className="h-4 bg-slate-800/70 rounded flex-1"
                style={{ opacity: 1 - cIdx * 0.1 }}
              ></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ChartSkeleton: React.FC<{ height?: string }> = ({ height = 'h-64' }) => {
  return (
    <div
      className={`w-full ${height} rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col justify-between animate-pulse`}
    >
      <div className="flex items-center justify-between">
        <div className="h-4 bg-slate-800 rounded w-1/4"></div>
        <div className="h-4 bg-slate-800 rounded w-16"></div>
      </div>
      <div className="flex items-end gap-3 h-36 px-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 bg-slate-800/70 rounded-t"
            style={{ height: `${20 + ((i * 17) % 80)}%` }}
          ></div>
        ))}
      </div>
      <div className="h-3 bg-slate-800/50 rounded w-1/2"></div>
    </div>
  );
};
