import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const getColors = () => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'resolved':
      case 'verified':
      case 'active':
      case 'filed':
        return 'bg-emerald-950/60 text-emerald-400 border-emerald-800/80';
      case 'flagged':
      case 'escalated':
      case 'blocked':
      case 'critical':
      case 'confirmed suspicious':
        return 'bg-rose-950/60 text-rose-400 border-rose-800/80';
      case 'under review':
      case 'investigating':
      case 'under investigation':
      case 'pending':
      case 'enhanced due diligence':
        return 'bg-blue-950/60 text-blue-400 border-blue-800/80';
      case 'new':
      case 'open':
      case 'draft':
        return 'bg-amber-950/60 text-amber-400 border-amber-800/80';
      case 'false positive':
      case 'dormant':
      case 'closed':
      default:
        return 'bg-slate-800/80 text-slate-300 border-slate-700';
    }
  };

  const sizeClasses = size === 'sm' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border ${sizeClasses} ${getColors()}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-75"></span>
      {status}
    </span>
  );
};
