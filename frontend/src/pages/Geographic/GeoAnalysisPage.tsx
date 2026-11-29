import React, { useEffect, useState } from 'react';
import { dashboardService } from '../../api/services';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { Globe, ShieldAlert, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';

export const GeoAnalysisPage: React.FC = () => {
  const [geoData, setGeoData] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchGeoData = async () => {
    setLoading(true);
    try {
      const data = await dashboardService.getGeographicRisk();
      setGeoData(data);
    } catch (err) {
      console.error('Error loading geo data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGeoData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Globe className="w-7 h-7 text-blue-400" />
            <span>Geographic & Cross-Border Risk Matrix</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Global FATF risk classification, tax haven secrecy indices, and jurisdictional transaction volumes.
          </p>
        </div>

        <button
          onClick={fetchGeoData}
          title="Refresh Jurisdictions"
          className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Jurisdictions Risk Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Jurisdiction</th>
                <th className="py-3.5 px-4 font-semibold">ISO Code</th>
                <th className="py-3.5 px-4 font-semibold">FATF / Secrecy Classification</th>
                <th className="py-3.5 px-4 font-semibold">Monitored Volume</th>
                <th className="py-3.5 px-4 font-semibold">Transaction Count</th>
                <th className="py-3.5 px-4 font-semibold">Suspicious Flagged</th>
                <th className="py-3.5 px-4 font-semibold">Suspicious Volume</th>
                <th className="py-3.5 px-4 font-semibold">Average Risk Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                      <span>Loading jurisdictional risk data...</span>
                    </div>
                  </td>
                </tr>
              ) : (
                geoData.map((country) => (
                  <tr key={country.country_code} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-white">{country.country_name}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-400">{country.country_code}</td>
                    <td className="py-3.5 px-4">
                      {country.is_high_risk ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-950/80 text-rose-400 border border-rose-800">
                          <ShieldAlert className="w-3 h-3" />
                          <span>FATF Sanctioned / Haven</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800">
                          <CheckCircle className="w-3 h-3" />
                          <span>FATF Compliant</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-100">
                      {formatCurrency(country.transaction_volume)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">
                      {formatNumber(country.transaction_count)}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className={country.suspicious_count > 0 ? 'text-rose-400 font-bold' : 'text-slate-500'}>
                        {country.suspicious_count} txs
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-200">
                      {formatCurrency(country.total_suspicious_amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              country.average_risk_score >= 50 ? 'bg-rose-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, country.average_risk_score)}%` }}
                          />
                        </div>
                        <span className="font-mono font-bold text-slate-200 text-xs">
                          {country.average_risk_score}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
