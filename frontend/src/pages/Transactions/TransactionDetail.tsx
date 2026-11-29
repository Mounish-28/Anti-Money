import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { transactionService, caseService } from '../../api/services';
import { Transaction } from '../../types';
import { RiskBadge } from '../../components/common/RiskBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { RiskGauge } from '../../components/common/RiskGauge';
import { ExplainableAIRiskBreakdown } from '../../components/xai/ExplainableAIRiskBreakdown';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  ArrowLeft,
  ShieldAlert,
  ArrowRight,
  User,
  CreditCard,
  Globe,
  FileSearch,
  CheckCircle,
  AlertTriangle,
  Building,
  Layers,
} from 'lucide-react';

export const TransactionDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [creatingCase, setCreatingCase] = useState<boolean>(false);

  useEffect(() => {
    const fetchDetail = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const data = await transactionService.getById(id);
        setTransaction(data);
      } catch (err) {
        console.error('Error fetching transaction detail:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  const handleOpenInvestigationCase = async () => {
    if (!transaction) return;
    setCreatingCase(true);
    try {
      const casePayload = {
        title: `Investigation: ${transaction.sender_name} - ${transaction.pattern_detected || 'High-Risk Transfer'}`,
        summary: `Automated case initiated from transaction ${transaction.transaction_id}. Flagged with composite risk score of ${transaction.risk_score}/100.`,
        customer_id: transaction.sender_account_id, // sender customer
        risk_level: transaction.risk_level,
        total_suspicious_amount: transaction.amount,
        transaction_count: 1,
        evidence_payload: {
          transaction_id: transaction.transaction_id,
          amount: transaction.amount,
          pattern: transaction.pattern_detected,
          rule_violations: transaction.rule_violations,
        },
      };
      const res = await caseService.create(casePayload);
      navigate(`/investigations/${res.id || ''}`);
    } catch (err) {
      console.error('Error opening case:', err);
    } finally {
      setCreatingCase(false);
    }
  };

  if (loading || !transaction) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-400">Loading Transaction Forensic Dossier...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Link
          to="/transactions"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Transaction Monitoring</span>
        </Link>

        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenInvestigationCase}
            disabled={creatingCase}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-rose-600/30 flex items-center gap-2"
          >
            <FileSearch className="w-4 h-4" />
            <span>{creatingCase ? 'Creating Case...' : 'Open Investigation Case'}</span>
          </button>
        </div>
      </div>

      {/* Transaction Header Banner */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="font-mono text-xs text-blue-400 font-bold">{transaction.transaction_id}</span>
            <RiskBadge level={transaction.risk_level} score={transaction.risk_score} />
            <StatusBadge status={transaction.status} />
          </div>
          <h2 className="text-2xl font-extrabold text-white">
            {formatCurrency(transaction.amount, transaction.currency)}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Initiated on <span className="text-slate-200 font-mono">{formatDate(transaction.timestamp)}</span> via{' '}
            <strong className="text-white">{transaction.transaction_type}</strong>
          </p>
        </div>

        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-center gap-6">
          <RiskGauge score={transaction.risk_score} size={100} strokeWidth={8} />
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Pattern / Typology
            </span>
            <span className="text-sm font-bold text-rose-400 mt-0.5 block">
              {transaction.pattern_detected || 'Standard Anomaly Check'}
            </span>
            <span className="text-[11px] text-slate-400 mt-1 block">
              Rule Score: <strong className="text-white">{transaction.rule_score}</strong> | ML Score:{' '}
              <strong className="text-white">{transaction.ml_score}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Corridor & Parties Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sender Party */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-blue-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Originating Sender</h3>
            </div>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              {transaction.sender_country}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Sender Entity:</span>
              <span className="font-bold text-white">{transaction.sender_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Account ID / Number:</span>
              <span className="font-mono text-blue-400">ACC-SND-{transaction.sender_account_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Jurisdiction:</span>
              <span className="font-medium text-slate-200">{transaction.sender_country}</span>
            </div>
          </div>
        </div>

        {/* Receiver Party */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Building className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Destination Receiver</h3>
            </div>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              {transaction.receiver_country}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Receiver Entity:</span>
              <span className="font-bold text-white">{transaction.receiver_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Account ID / Number:</span>
              <span className="font-mono text-indigo-400">ACC-RCV-{transaction.receiver_account_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Jurisdiction:</span>
              <span className="font-medium text-slate-200">{transaction.receiver_country}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Explainable AI & Heuristics Section */}
      <ExplainableAIRiskBreakdown
        riskScore={transaction.risk_score}
        riskLevel={transaction.risk_level}
        ruleScore={transaction.rule_score}
        mlScore={transaction.ml_score}
        customerScore={transaction.customer_score}
        networkScore={transaction.network_score}
        geoScore={transaction.geo_score}
        riskIndicators={transaction.risk_indicators || []}
        featureImportances={transaction.ml_feature_importances || {}}
        reasons={
          transaction.risk_indicators?.map((i) => `+ ${i.description}`) || [
            '+ Monitored and validated through normative financial flow checks.',
          ]
        }
      />
    </div>
  );
};
