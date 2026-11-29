import React, { useState } from 'react';
import { detectionService } from '../../api/services';
import { RiskBadge } from '../../components/common/RiskBadge';
import { RiskGauge } from '../../components/common/RiskGauge';
import { ExplainableAIRiskBreakdown } from '../../components/xai/ExplainableAIRiskBreakdown';
import { formatCurrency } from '../../utils/formatters';
import {
  Activity,
  Play,
  Sparkles,
  ShieldAlert,
  CheckCircle,
  FileCode,
  Layers,
  ArrowRight,
  Info,
} from 'lucide-react';

const SCENARIO_PRESETS = [
  {
    name: 'Indian Hawala / Mule Burst (₹8,50,000)',
    desc: 'High-velocity structuring across domestic Indian accounts to evade PMLA limits',
    payload: {
      amount: 850000.0,
      currency: 'INR',
      sender_account_number: 'ACC-HDFC-991204',
      receiver_account_number: 'ACC-ICICI-882319',
      sender_name: 'Rajesh Kumar Verma',
      receiver_name: 'Vikramaditya Trading LLP',
      sender_country: 'IND',
      receiver_country: 'IND',
      transaction_type: 'Wire Transfer',
    },
  },
  {
    name: 'Normal Standard Retail Transfer ($750)',
    desc: 'Regular domestic retail transfer with normative behavior profile',
    payload: {
      amount: 750.0,
      currency: 'USD',
      sender_account_number: 'ACC-100001',
      receiver_account_number: 'ACC-100002',
      sender_name: 'James Smith',
      receiver_name: 'Emma Johnson',
      sender_country: 'USA',
      receiver_country: 'USA',
      transaction_type: 'Wire Transfer',
    },
  },
  {
    name: 'High-Risk Sanctioned FATF Corridor ($85k)',
    desc: 'Cross-border fund transfer involving Panama tax haven and high amount',
    payload: {
      amount: 85000.0,
      currency: 'USD',
      sender_account_number: 'ACC-100012',
      receiver_account_number: 'ACC-100045',
      sender_name: 'Panama Offshore Holdings Inc',
      receiver_name: 'Cayman Prime Trust Ltd',
      sender_country: 'PAN',
      receiver_country: 'CYM',
      transaction_type: 'International Transfer',
    },
  },
  {
    name: 'Structuring / CTR Evader ($9,450)',
    desc: 'Sub-threshold transfer designed to evade regulatory CTR mandatory reporting',
    payload: {
      amount: 9450.0,
      currency: 'USD',
      sender_account_number: 'ACC-100020',
      receiver_account_number: 'ACC-100105',
      sender_name: 'Smurf Ring Member A',
      receiver_name: 'Collector Hub Account',
      sender_country: 'USA',
      receiver_country: 'USA',
      transaction_type: 'Cash Deposit',
    },
  },
  {
    name: 'Rapid High-Velocity Crypto Off-Ramp ($18.5k)',
    desc: 'Sudden spike of $18,500 to unregulated cryptocurrency exchange',
    payload: {
      amount: 18500.0,
      currency: 'USD',
      sender_account_number: 'ACC-100030',
      receiver_account_number: 'ACC-CRYPTO-99',
      sender_name: 'Alpha Oceanic Consulting',
      receiver_name: 'Unregulated Crypto Vault',
      sender_country: 'USA',
      receiver_country: 'IRN',
      transaction_type: 'Crypto Purchase',
    },
  },
];

export const LiveDetectionPage: React.FC = () => {
  const [formData, setFormData] = useState(SCENARIO_PRESETS[0].payload);
  const [result, setResult] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const handleRunAnalysis = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const data = await detectionService.analyzeSingle(formData);
      setResult(data);
    } catch (err) {
      console.error('Error running live detection:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectScenario = (preset: typeof SCENARIO_PRESETS[0]) => {
    setFormData(preset.payload);
    setResult(null);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <Activity className="w-7 h-7 text-blue-400" />
          <span>Real-Time AML Detection Sandbox</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Evaluate custom or streaming transaction payloads in multi-currency (INR ₹, USD $, EUR €) through the multi-tiered detection engine.
        </p>
      </div>

      {/* Scenario Presets Selector */}
      <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-xl space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Load Test Scenario Simulation Presets:</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {SCENARIO_PRESETS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectScenario(preset)}
              className="p-3 rounded-xl border border-slate-800 bg-slate-950/60 hover:bg-slate-800/60 hover:border-slate-700 text-left transition-all group"
            >
              <h4 className="text-xs font-bold text-white group-hover:text-blue-400">{preset.name}</h4>
              <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">{preset.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Two Column Form & Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Input Form (5 cols) */}
        <div className="lg:col-span-5 p-6 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-2xl space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Transaction Payload</h3>

          <form onSubmit={handleRunAnalysis} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-slate-300 font-medium mb-1">
                  Amount ({formData.currency === 'INR' ? '₹ INR' : formData.currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Currency</label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Sender Account</label>
                <input
                  type="text"
                  required
                  value={formData.sender_account_number}
                  onChange={(e) => setFormData({ ...formData, sender_account_number: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Receiver Account</label>
                <input
                  type="text"
                  required
                  value={formData.receiver_account_number}
                  onChange={(e) => setFormData({ ...formData, receiver_account_number: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Sender Name</label>
                <input
                  type="text"
                  required
                  value={formData.sender_name}
                  onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Receiver Name</label>
                <input
                  type="text"
                  required
                  value={formData.receiver_name}
                  onChange={(e) => setFormData({ ...formData, receiver_name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Sender Country (ISO-3)</label>
                <input
                  type="text"
                  required
                  value={formData.sender_country}
                  onChange={(e) => setFormData({ ...formData, sender_country: e.target.value.toUpperCase() })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 font-mono uppercase focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Receiver Country (ISO-3)</label>
                <input
                  type="text"
                  required
                  value={formData.receiver_country}
                  onChange={(e) => setFormData({ ...formData, receiver_country: e.target.value.toUpperCase() })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 font-mono uppercase focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Transaction Type</label>
              <select
                value={formData.transaction_type}
                onChange={(e) => setFormData({ ...formData, transaction_type: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Wire Transfer">Wire Transfer / IMPS / RTGS</option>
                <option value="International Transfer">International Transfer / Swift</option>
                <option value="Cash Deposit">Cash Deposit</option>
                <option value="Crypto Purchase">Crypto Purchase</option>
                <option value="ACH">ACH / Direct Debit</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{loading ? 'Evaluating Pipeline...' : 'Execute AML Detection Pipeline'}</span>
            </button>
          </form>
        </div>

        {/* Right Output Results (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {result ? (
            <div className="space-y-6">
              {/* Verdict Header Banner */}
              <div
                className={`p-6 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-center justify-between gap-6 ${
                  result.is_suspicious
                    ? 'border-rose-800/80 bg-rose-950/20'
                    : 'border-emerald-800/80 bg-emerald-950/20'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Surveillance Verdict
                    </span>
                    <RiskBadge level={result.risk_level} score={result.risk_score} />
                  </div>
                  <h3 className="text-xl font-extrabold text-white">
                    {result.is_suspicious ? 'Flagged as Suspicious Activity' : 'Approved (Low AML Risk)'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 font-mono">
                    Action Recommendation: <strong className="text-amber-400">{result.recommended_action}</strong>
                  </p>
                </div>

                <RiskGauge score={result.risk_score} size={90} strokeWidth={8} showLabels={false} />
              </div>

              {/* Explainable AI Risk Attribution */}
              <ExplainableAIRiskBreakdown
                riskScore={result.risk_score}
                riskLevel={result.risk_level}
                ruleScore={result.component_scores?.rule_score || 0}
                mlScore={result.component_scores?.ml_score || 0}
                customerScore={result.component_scores?.customer_score || 0}
                networkScore={result.component_scores?.network_score || 0}
                geoScore={result.component_scores?.geo_score || 0}
                riskIndicators={result.risk_indicators || []}
                featureImportances={result.ml_feature_importances || {}}
                reasons={result.natural_language_reasons || []}
              />
            </div>
          ) : (
            <div className="h-full min-h-[420px] rounded-2xl border border-slate-800 bg-slate-900/40 p-8 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-slate-800/80 flex items-center justify-center text-slate-400 mb-3 border border-slate-700">
                <FileCode className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-white">Ready for Real-Time Evaluation</h3>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                Configure transaction parameters or select a scenario simulation preset (including Indian Hawala preset), then click Execute Pipeline.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
