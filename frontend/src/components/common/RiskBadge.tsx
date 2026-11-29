import React from 'react';
import { RiskLevel } from '../../types';
import { getRiskColor } from '../../utils/formatters';
import { ShieldAlert, ShieldCheck, Shield, AlertTriangle } from 'lucide-react';

interface RiskBadgeProps {
  level: RiskLevel | string;
  score?: number;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  level,
  score,
  showIcon = true,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1 font-semibold',
    lg: 'text-sm px-3.5 py-1.5 font-bold',
  };

  const getIcon = () => {
    switch (level?.toLowerCase()) {
      case 'critical':
        return <ShieldAlert className="w-3.5 h-3.5 mr-1 text-rose-400 animate-pulse" />;
      case 'high':
        return <AlertTriangle className="w-3.5 h-3.5 mr-1 text-orange-400" />;
      case 'medium':
        return <Shield className="w-3.5 h-3.5 mr-1 text-amber-400" />;
      case 'low':
      default:
        return <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-400" />;
    }
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border backdrop-blur-sm ${sizeClasses[size]} ${getRiskColor(
        level
      )}`}
    >
      {showIcon && getIcon()}
      <span>{level}</span>
      {score !== undefined && (
        <span className="ml-1.5 opacity-80 font-mono text-[11px]">({score})</span>
      )}
    </span>
  );
};
