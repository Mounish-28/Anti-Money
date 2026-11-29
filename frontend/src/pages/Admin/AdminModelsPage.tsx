import React, { useEffect, useState } from 'react';
import { adminService } from '../../api/services';
import { MLModelInfo } from '../../types';
import { formatDate } from '../../utils/formatters';
import {
  Cpu,
  Brain,
  RefreshCw,
  TrendingUp,
  CheckCircle2,
  Sliders,
  Layers,
  Sparkles,
} from 'lucide-react';

export const AdminModelsPage: React.FC = () => {
  const [models, setModels] = useState<MLModelInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [retraining, setRetraining] = useState<boolean>(false);
  const [retrainSuccessMsg, setRetrainSuccessMsg] = useState<string | null>(null);

  const fetchModels = async () => {
    setLoading(true);
    try {
      const data = await adminService.getModels();
      setModels(data);
    } catch (err) {
      console.error('Error loading ML models:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const handleRetrain = async () => {
    setRetraining(true);
    setRetrainSuccessMsg(null);
    try {
      const res = await adminService.retrainModel();
      setRetrainSuccessMsg(
        `Retraining completed! New precision: ${(res.precision * 100).toFixed(1)}%, F1-Score: ${(
          res.f1_score * 100
        ).toFixed(1)}%`
      );
      fetchModels();
    } catch (err) {
      console.error('Error retraining model:', err);
    } finally {
      setRetraining(false);
    }
  };

  const activeModel = models.find((m) => m.status === 'Active') || models[0];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Cpu className="w-7 h-7 text-indigo-400" />
            <span>ML Model Registry & Anomaly Engine</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Unsupervised Isolation Forest + Supervised ensemble financial crime scoring pipelines.
          </p>
        </div>

        <button
          onClick={handleRetrain}
          disabled={retraining}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-600/30 flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${retraining ? 'animate-spin' : ''}`} />
          <span>{retraining ? 'Calibrating Model...' : 'Retrain with Analyst Feedback'}</span>
        </button>
      </div>

      {retrainSuccessMsg && (
        <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-800 flex items-center gap-3 text-emerald-300 text-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{retrainSuccessMsg}</span>
        </div>
      )}

      {/* Active Model Performance Card */}
      {activeModel && (
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800 font-bold">
                  Active Production Model
                </span>
                <span className="text-xs text-slate-400 font-mono">Version: {activeModel.version}</span>
              </div>
              <h2 className="text-xl font-bold text-white mt-1">{activeModel.model_name}</h2>
              <p className="text-xs text-slate-400">
                Algorithm: <strong className="text-slate-200">{activeModel.model_type}</strong> | Trained On:{' '}
                <span className="font-mono text-slate-300">{formatDate(activeModel.trained_at)}</span>
              </p>
            </div>
          </div>

          {/* Core Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Precision</span>
              <span className="text-2xl font-bold font-mono text-blue-400 mt-1 block">
                {(activeModel.precision * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Recall</span>
              <span className="text-2xl font-bold font-mono text-indigo-400 mt-1 block">
                {(activeModel.recall * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">F1-Score</span>
              <span className="text-2xl font-bold font-mono text-purple-400 mt-1 block">
                {(activeModel.f1_score * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">AUC - ROC</span>
              <span className="text-2xl font-bold font-mono text-emerald-400 mt-1 block">
                {(activeModel.auc_roc * 100).toFixed(1)}%
              </span>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">False Positive</span>
              <span className="text-2xl font-bold font-mono text-amber-400 mt-1 block">
                {(activeModel.false_positive_rate * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Engineered Features List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Engineered Anomaly Feature Vectors ({activeModel.feature_names?.length || 11})
            </h4>
            <div className="flex flex-wrap gap-2">
              {(activeModel.feature_names || [
                'log_amount', 'amount_to_baseline_ratio', 'z_score_amount', 'turnover_utilization',
                'is_high_risk_sender_country', 'is_high_risk_receiver_country', 'is_crypto_tx',
                'is_cash_tx', 'is_dormant_account', 'sender_historical_suspicious_count', 'balance_to_amount_ratio'
              ]).map((feat, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-blue-300"
                >
                  {feat}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
