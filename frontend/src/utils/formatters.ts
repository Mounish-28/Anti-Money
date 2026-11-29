import { RiskLevel } from '../types';

export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  const num = Number(amount) || 0;
  const curr = (currency || 'USD').toUpperCase();

  if (curr === 'INR' || curr === '₹' || curr === 'RUPEE' || curr === 'RS') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }

  if (curr === 'EUR' || curr === '€') {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }

  if (curr === 'GBP' || curr === '£') {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatNumber = (value: number): string => {
  return new Intl.NumberFormat('en-US').format(value || 0);
};

export const formatDate = (dateStr: string): string => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

export const getRiskColor = (level: RiskLevel | string): string => {
  switch (level?.toLowerCase()) {
    case 'critical':
      return 'text-rose-400 bg-rose-950/60 border-rose-800';
    case 'high':
      return 'text-orange-400 bg-orange-950/60 border-orange-800';
    case 'medium':
      return 'text-amber-400 bg-amber-950/60 border-amber-800';
    case 'low':
    default:
      return 'text-emerald-400 bg-emerald-950/60 border-emerald-800';
  }
};

export const getRiskBadgeHex = (score: number): string => {
  if (score >= 75) return '#ef4444'; // Red
  if (score >= 50) return '#f97316'; // Orange
  if (score >= 25) return '#f59e0b'; // Amber
  return '#10b981'; // Green
};
