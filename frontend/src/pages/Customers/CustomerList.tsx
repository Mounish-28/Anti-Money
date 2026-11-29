import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customerService } from '../../api/services';
import { Customer } from '../../types';
import { RiskBadge } from '../../components/common/RiskBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  Search,
  Users,
  ChevronLeft,
  ChevronRight,
  Eye,
  Building,
  User,
} from 'lucide-react';

export const CustomerList: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(20);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [riskLevel, setRiskLevel] = useState<string>('');
  const [kycStatus, setKycStatus] = useState<string>('');
  const [customerType, setCustomerType] = useState<string>('');
  const [country, setCountry] = useState<string>('');

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const data = await customerService.list({
        page,
        limit,
        search: search || undefined,
        risk_level: riskLevel || undefined,
        kyc_status: kycStatus || undefined,
        customer_type: customerType || undefined,
        country: country || undefined,
      });
      setCustomers(data.items);
      setTotal(data.total);
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [page, limit, riskLevel, kycStatus, customerType, country]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchCustomers();
  };

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Customer Risk Profiles & KYC
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Analyze customer behavioral baselines, transaction volumes, counterparties, and risk scores.
          </p>
        </div>

        <div className="font-mono text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
          <span>Monitored Entities: <strong className="text-white">{total}</strong></span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-md shadow-xl">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[240px] relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search Customer ID, Name, Email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <select
            value={riskLevel}
            onChange={(e) => {
              setRiskLevel(e.target.value);
              setPage(1);
            }}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">All Risk Levels</option>
            <option value="Critical">Critical Risk (75-100)</option>
            <option value="High">High Risk (50-74)</option>
            <option value="Medium">Medium Risk (25-49)</option>
            <option value="Low">Low Risk (0-24)</option>
          </select>

          <select
            value={kycStatus}
            onChange={(e) => {
              setKycStatus(e.target.value);
              setPage(1);
            }}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">All KYC Statuses</option>
            <option value="Verified">Verified</option>
            <option value="Enhanced Due Diligence">Enhanced Due Diligence</option>
            <option value="Pending">Pending</option>
          </select>

          <select
            value={customerType}
            onChange={(e) => {
              setCustomerType(e.target.value);
              setPage(1);
            }}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">All Entity Types</option>
            <option value="Individual">Individual</option>
            <option value="Corporate">Corporate</option>
          </select>

          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all"
          >
            Search
          </button>
        </form>
      </div>

      {/* Customer Data Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Customer ID</th>
                <th className="py-3.5 px-4 font-semibold">Entity Name</th>
                <th className="py-3.5 px-4 font-semibold">Type</th>
                <th className="py-3.5 px-4 font-semibold">Country</th>
                <th className="py-3.5 px-4 font-semibold">KYC Status</th>
                <th className="py-3.5 px-4 font-semibold">Avg Tx Amount</th>
                <th className="py-3.5 px-4 font-semibold">Flagged Count</th>
                <th className="py-3.5 px-4 font-semibold">Risk Score</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                      <span>Loading customer profiles...</span>
                    </div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No customers match the selected filter.
                  </td>
                </tr>
              ) : (
                customers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-400">
                      <Link to={`/customers/${cust.id}`} className="hover:underline">
                        {cust.customer_id}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-white">
                      <div className="flex items-center gap-2">
                        {cust.customer_type === 'Corporate' ? (
                          <Building className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        ) : (
                          <User className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        )}
                        <span>{cust.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 text-[11px]">{cust.customer_type}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{cust.country_code}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={cust.kyc_status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-200">
                      {formatCurrency(cust.avg_transaction_amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      {cust.suspicious_transaction_count > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-950/60 text-rose-400 border border-rose-800 font-bold text-[11px]">
                          {cust.suspicious_transaction_count} flagged
                        </span>
                      ) : (
                        <span className="text-slate-500 font-mono">0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <RiskBadge level={cust.risk_level} score={cust.risk_score} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/customers/${cust.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-400 hover:text-blue-300 px-2.5 py-1 rounded-lg bg-blue-950/40 border border-blue-800/50 hover:bg-blue-900/50"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Profile</span>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60 text-xs text-slate-400">
          <div>
            Showing <span className="font-semibold text-slate-200">{Math.min(total, (page - 1) * limit + 1)}</span> to{' '}
            <span className="font-semibold text-slate-200">{Math.min(total, page * limit)}</span> of{' '}
            <span className="font-semibold text-slate-200">{total}</span> customers
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-slate-300 font-medium">
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
