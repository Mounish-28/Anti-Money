import React from 'react';
import { RiskIndicator } from '../../types';
import { Sparkles, Brain, ShieldAlert, Cpu, Network, Globe, User } from 'lucide-react';
import { getRiskColor } from '../../utils/formatters';

interface ExplainableAIRiskBreakdownProps {
  riskScore: number;
  riskLevel: string;
  ruleScore?: number;
  mlScore?: number;
  customerScore?: number;
  networkScore?: number;
  geoScore?: number;
  riskIndicators?: RiskIndicator[];
  featureImportances?: Record<string, number>;
  reasons?: string[];
}

export const ExplainableAIRiskBreakdown: React.FC<ExplainableAIRiskBreakdownProps> = ({
  riskScore,
  riskLevel,
  ruleScore = 0,
  mlScore = 0,
  customerScore = 0,
  networkScore = 0,
  geoScore = 0,
  riskIndicators = [],
  featureImportances = {},
  reasons = [],
}) => {
  const componentMetrics = [
    { label: 'Rule Engine Score', score: ruleScore, weight: '35%', icon: ShieldAlert, color: 'text-rose-400 bg-rose-500' },
    { label: 'ML Anomaly Score', score: mlScore, weight: '25%', icon: Brain, color: 'text-indigo-400 bg-indigo-500' },
    { label: 'Customer Risk Profile', score: customerScore, weight: '15%', icon: User, color: 'text-amber-400 bg-amber-500' },
    { label: 'Graph Topology Risk', score: networkScore, weight: '15%', icon: Network, color: 'text-blue-400 bg-blue-500' },
    { label: 'Geographic / FATF Risk', score: geoScore, weight: '10%', icon: Globe, color: 'text-emerald-400 bg-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Natural Language Explanation Box */}
      <div className="p-5 rounded-xl border border-blue-900/60 bg-gradient-to-br from-blue-950/40 via-slate-900/80 to-slate-900/90 shadow-xl">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-blue-300">
            Explainable AI — Natural Language Risk Drivers
          </h4>
        </div>
        <div className="space-y-2">
          {reasons && reasons.length > 0 ? (
            reasons.map((reason, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm text-slate-200">
                <span className="text-blue-400 font-bold font-mono">›</span>
                <span className="font-medium">{reason.startsWith('+') ? reason.substring(2) : reason}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400">Transaction metrics adhere to typical normative baseline ranges.</p>
          )}
        </div>
      </div>

      {/* Multi-Component Risk Contribution Bars */}
      <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 shadow-lg">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center justify-between">
          <span>Component Breakdown & Weighting</span>
          <span className="font-mono text-white text-sm">Composite: {riskScore}/100</span>
        </h4>
        <div className="space-y-3.5">
          {componentMetrics.map((comp, idx) => (
            <div key={idx}>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <comp.icon className={`w-3.5 h-3.5 ${comp.color.split(' ')[0]}`} />
                  <span className="font-medium text-slate-300">{comp.label}</span>
                  <span className="text-[10px] text-slate-400 font-mono">({comp.weight})</span>
                </div>
                <span className="font-mono font-bold text-slate-200">{Math.round(comp.score)}/100</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${comp.color.split(' ')[1]}`}
                  style={{ width: `${Math.min(100, Math.max(0, comp.score))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Key Risk Indicators Cards */}
      {riskIndicators && riskIndicators.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Triggered Heuristics & Statistical Indicators ({riskIndicators.length})
          </h4>
          <div className="grid grid-cols-1 gap-2.5">
            {riskIndicators.map((ind, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg border border-slate-800 bg-slate-900/40 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-white">{ind.indicator}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getRiskColor(
                        ind.severity
                      )}`}
                    >
                      {ind.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{ind.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] text-slate-400 block uppercase font-medium">Confidence</span>
                  <span className="text-xs font-mono font-bold text-blue-400">
                    {Math.round(ind.confidence_score * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
