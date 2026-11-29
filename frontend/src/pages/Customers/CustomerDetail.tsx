import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { customerService } from '../../api/services';
import { Customer, Transaction } from '../../types';
import { RiskBadge } from '../../components/common/RiskBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { RiskGauge } from '../../components/common/RiskGauge';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  ArrowLeft,
  User,
  Building,
  CreditCard,
  Globe,
  Activity,
  ArrowUpRight,
  ArrowDownLeft,
  AlertTriangle,
  History,
  Shield,
  Layers,
} from 'lucide-react';

export const CustomerDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [custData, txsData] = await Promise.all([
          customerService.getById(id),
          customerService.getTransactions(id, 30),
        ]);
        setCustomer(custData);
        setTransactions(txsData);
      } catch (err) {
        console.error('Error fetching customer detail:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading || !customer) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-400">Loading Customer Risk Dossier...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Back Link */}
      <Link
        to="/customers"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Customer Profiles</span>
      </Link>

      {/* Customer Header Dossier */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="font-mono text-xs text-blue-400 font-bold">{customer.customer_id}</span>
            <RiskBadge level={customer.risk_level} score={customer.risk_score} />
            <StatusBadge status={customer.kyc_status} />
          </div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
            {customer.customer_type === 'Corporate' ? (
              <Building className="w-6 h-6 text-indigo-400" />
            ) : (
              <User className="w-6 h-6 text-blue-400" />
            )}
            <span>{customer.name}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Country: <strong className="text-white font-mono">{customer.country_code}</strong> | Industry:{' '}
            <span className="text-slate-200">{customer.occupation_industry || 'Standard Retail'}</span>
          </p>
        </div>

        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-center gap-6">
          <RiskGauge score={customer.risk_score} size={100} strokeWidth={8} />
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Expected Turnover
            </span>
            <span className="text-base font-bold text-white mt-0.5 block font-mono">
              {formatCurrency(customer.expected_monthly_turnover)} / mo
            </span>
            <span className="text-[11px] text-slate-400 mt-1 block">
              Historical Flagged Count: <strong className="text-rose-400">{customer.suspicious_transaction_count}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Behavioral Profile & Baseline Range */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Normal Transaction Range</p>
          <h4 className="text-lg font-bold font-mono text-slate-100 mt-1">
            {formatCurrency(customer.normal_transaction_range?.min || 100)} —{' '}
            {formatCurrency(customer.normal_transaction_range?.max || 5000)}
          </h4>
          <p className="text-xs text-slate-400 mt-2">
            Average baseline amount: {formatCurrency(customer.avg_transaction_amount)}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Transaction Frequency</p>
          <h4 className="text-lg font-bold text-slate-100 mt-1">
            {customer.behavioral_profile?.typical_frequency || 'Regular Daily'}
          </h4>
          <p className="text-xs text-slate-400 mt-2">
            Dominant Currency: {customer.behavioral_profile?.dominant_currency || 'USD'}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Connected Accounts</p>
          <h4 className="text-lg font-bold text-blue-400 mt-1 font-mono">
            {customer.accounts?.length || 1} Active Account(s)
          </h4>
          <p className="text-xs text-slate-400 mt-2">
            Primary: {customer.accounts?.[0]?.account_number || 'N/A'}
          </p>
        </div>
      </div>

      {/* Accounts & Frequent Counterparties */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Associated Accounts */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-blue-400" />
            <span>Associated Financial Accounts ({customer.accounts?.length || 0})</span>
          </h3>
          <div className="space-y-2.5">
            {customer.accounts?.map((acc) => (
              <div
                key={acc.id}
                className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/60 flex items-center justify-between"
              >
                <div>
                  <span className="font-mono text-xs font-bold text-white block">{acc.account_number}</span>
                  <span className="text-[11px] text-slate-400">{acc.account_type}</span>
                </div>
                <div className="text-right">
                  <span className="font-mono text-xs font-bold text-slate-100 block">
                    {formatCurrency(acc.balance, acc.currency)}
                  </span>
                  <StatusBadge status={acc.status} size="sm" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Counterparty Network */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>Frequent Counterparties & Corridors</span>
          </h3>
          <div className="space-y-2.5">
            {customer.recent_counterparties && customer.recent_counterparties.length > 0 ? (
              customer.recent_counterparties.slice(0, 4).map((cp, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    {cp.direction === 'OUTGOING' ? (
                      <ArrowUpRight className="w-4 h-4 text-rose-400" />
                    ) : (
                      <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                    )}
                    <div>
                      <span className="font-semibold text-white block">{cp.counterparty_name}</span>
                      <span className="font-mono text-[10px] text-slate-400">Jurisdiction: {cp.country}</span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-slate-200">{formatCurrency(cp.amount)}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400">No external counterparty activity recorded.</p>
            )}
          </div>
        </div>
      </div>

      {/* Transaction History for Customer */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl overflow-hidden p-5">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
          <History className="w-4 h-4 text-blue-400" />
          <span>Customer Transaction History ({transactions.length})</span>
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px]">
              <tr>
                <th className="py-2.5 px-3">TX ID</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Counterparty</th>
                <th className="py-2.5 px-3">Amount</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Risk Score</th>
                <th className="py-2.5 px-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-blue-400">
                    <Link to={`/transactions/${tx.id}`}>{tx.transaction_id}</Link>
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-300">{formatDate(tx.timestamp)}</td>
                  <td className="py-3 px-3 font-semibold text-white">{tx.receiver_name}</td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-100">
                    {formatCurrency(tx.amount, tx.currency)}
                  </td>
                  <td className="py-3 px-3 text-slate-300">{tx.transaction_type}</td>
                  <td className="py-3 px-3">
                    <RiskBadge level={tx.risk_level} score={tx.risk_score} size="sm" />
                  </td>
                  <td className="py-3 px-3 text-right">
                    <Link
                      to={`/transactions/${tx.id}`}
                      className="text-xs font-bold text-blue-400 hover:text-blue-300"
                    >
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
