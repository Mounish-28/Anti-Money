import React from 'react';
import { getRiskBadgeHex } from '../../utils/formatters';

interface RiskGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showLabels?: boolean;
}

export const RiskGauge: React.FC<RiskGaugeProps> = ({
  score,
  size = 120,
  strokeWidth = 10,
  showLabels = true,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  // Semi-circle or 3/4 circle
  const progress = Math.min(100, Math.max(0, score)) / 100;
  const strokeDashoffset = circumference - progress * circumference;
  const colorHex = getRiskBadgeHex(score);

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full transform -rotate-90" viewBox={`0 0 ${size} ${size}`}>
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1e293b"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {/* Animated progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colorHex}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold font-mono text-white">{Math.round(score)}</span>
          <span className="text-[10px] uppercase font-bold text-slate-400">/ 100</span>
        </div>
      </div>
      {showLabels && (
        <div className="mt-2 text-center">
          <span
            className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
            style={{ color: colorHex, backgroundColor: `${colorHex}22` }}
          >
            {score >= 75 ? 'Critical Risk' : score >= 50 ? 'High Risk' : score >= 25 ? 'Medium Risk' : 'Low Risk'}
          </span>
        </div>
      )}
    </div>
  );
};
