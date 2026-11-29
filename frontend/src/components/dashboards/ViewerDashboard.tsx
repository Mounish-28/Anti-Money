import React, { useState, useEffect } from 'react';
import { dashboardService, reportService } from '../../api/services';
import { useToast } from '../../contexts/ToastContext';
import { DashboardSummary } from '../../types';
import { MetricCard } from '../common/MetricCard';
import { TrendLineChart } from '../charts/TrendLineChart';
import { RiskDonutChart } from '../charts/RiskDonutChart';
import { SeverityBarChart } from '../charts/SeverityBarChart';
import { TypologyBarChart } from '../charts/TypologyBarChart';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import {
  Eye,
  Lock,
  Download,
  FileText,
  Activity,
  AlertTriangle,
  Users,
  ShieldCheck,
  Globe,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  PieChart,
  BarChart3,
  Calendar,
  Layers,
} from 'lucide-react';

export const ViewerDashboard: React.FC = () => {
  const { success, error, info } = useToast();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [riskDistribution, setRiskDistribution] = useState<any[]>([]);
  const [alertsBySeverity, setAlertsBySeverity] = useState<any[]>([]);
  const [typologies, setTypologies] = useState<any[]>([]);
  const [geoRisk, setGeoRisk] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [daysFilter, setDaysFilter] = useState<number>(30);

  // Reporting Center State
  const [reportType, setReportType] = useState<string>('DAILY_AML');
  const [reportGenerating, setReportGenerating] = useState<boolean>(false);

  const fetchViewerData = async () => {
    setLoading(true);
    try {
      const [sumRes, trendsRes, riskDistRes, sevRes, typoRes, geoRes] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getTrends(daysFilter),
        dashboardService.getRiskDistribution(),
        dashboardService.getAlertsBySeverity(),
        dashboardService.getTypologies(),
        dashboardService.getGeographicRisk(),
      ]);
      setSummary(sumRes);
      setTrends(trendsRes);
      setRiskDistribution(riskDistRes);
      setAlertsBySeverity(sevRes);
      setTypologies(typoRes);
      setGeoRisk(geoRes);
    } catch (err) {
      console.error('Error fetching viewer data:', err);
      error('Failed to load executive intelligence charts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchViewerData();
  }, [daysFilter]);

  const handleGenerateReport = async (format: 'CSV' | 'PDF') => {
    setReportGenerating(true);
    try {
      if (format === 'CSV') {
        const url = reportService.getExportCsvUrl(reportType);
        window.open(url, '_blank');
        success('Export Initiated', `Downloading ${reportType} CSV export.`);
      } else {
        const url = reportService.getExportPdfUrl(reportType);
        window.open(url, '_blank');
        success('PDF Report Generated', `Downloading ${reportType} PDF summary report.`);
      }
    } catch (err) {
      error('Report generation failed');
    } finally {
      setReportGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Explicit Read-Only Persona Banner */}
      <div className="p-4 rounded-2xl border border-blue-900/60 bg-blue-950/20 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-900/40 text-blue-300 border border-blue-800/60 shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <span>Viewer Executive Mode (Read-Only)</span>
              <span className="px-2 py-0.2 rounded-full text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                AUDIT COMPLIANT
              </span>
            </h4>
            <p className="text-slate-400 mt-0.5">
              You have authorized read-only visibility for executive oversight, board reporting, and regulatory auditing. Modification actions are disabled.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Live Synced
          </span>
        </div>
      </div>

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Executive Financial Crime Intelligence Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Aggregated institutional surveillance metrics, topology distributions, and compliance reporting.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={daysFilter}
            onChange={(e) => setDaysFilter(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={60}>Last 60 Days</option>
            <option value={90}>Last 90 Days</option>
          </select>

          <button
            onClick={fetchViewerData}
            title="Refresh Metrics"
            className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Primary Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <MetricCard
          title="Monitored Transactions"
          value={formatNumber(summary?.total_transactions_analyzed || 0)}
          subValue={formatCurrency(summary?.total_transaction_value || 0)}
          icon={<Activity className="w-5 h-5" />}
          variant="primary"
          description="Surveillance volume in pipeline"
        />

        <MetricCard
          title="Flagged Suspicious Activity"
          value={formatNumber(summary?.suspicious_transactions_count || 0)}
          change={summary?.detection_rate}
          trend="up"
          icon={<AlertTriangle className="w-5 h-5" />}
          variant="danger"
          description="System-wide detection rate"
        />

        <MetricCard
          title="High-Risk Customer Entities"
          value={formatNumber(summary?.high_risk_customers_count || 0)}
          icon={<Users className="w-5 h-5" />}
          variant="warning"
          description="Enhanced Due Diligence watchlist"
        />

        <MetricCard
          title="Open Surveillance Alerts"
          value={formatNumber(summary?.open_aml_alerts_count || 0)}
          icon={<ShieldCheck className="w-5 h-5" />}
          variant="danger"
          description="Active institutional triage queue"
        />
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Suspicious Volume & Count Trend Chart */}
        <div className="lg:col-span-2 p-5 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Transaction Volume & Suspicious Heuristic Anomalies
              </h3>
              <p className="text-xs text-slate-400">Temporal surveillance trend across rolling window</p>
            </div>
          </div>
          <TrendLineChart data={trends} />
        </div>

        {/* Risk Score Distribution Donut */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-2">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Risk Classification Distribution
          </h3>
          <p className="text-xs text-slate-400">Institutional risk tiering matrix</p>
          <RiskDonutChart data={riskDistribution} />
        </div>
      </div>

      {/* Secondary Charts: Typologies & Severity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Typologies Breakdown */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-2">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Identified Money Laundering Typologies
          </h3>
          <p className="text-xs text-slate-400">Structuring, Layering, Circular Loops, Fan-In/Out clusters</p>
          <TypologyBarChart data={typologies} />
        </div>

        {/* Alerts by Severity */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-2">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Alert Severity Breakdown
          </h3>
          <p className="text-xs text-slate-400">Triage priority distributions</p>
          <SeverityBarChart data={alertsBySeverity} />
        </div>
      </div>

      {/* EXECUTIVE REPORTING CENTER */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              <span>Executive & Regulatory Reporting Center</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Export institutional compliance reports in regulatory-compliant CSV and formatted PDF.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Select Report Dossier</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="DAILY_AML">Daily AML Surveillance Activity Report</option>
              <option value="SAR_DOSSIER">Suspicious Activity Report (SAR) Filing Package</option>
              <option value="HIGH_RISK_CUSTOMERS">High-Risk Customer & PEP Watchlist Audit</option>
              <option value="EXECUTIVE_SUMMARY">Board Executive Risk & Compliance Summary</option>
            </select>
          </div>

          <div className="col-span-2 flex items-end gap-3">
            <button
              onClick={() => handleGenerateReport('CSV')}
              disabled={reportGenerating}
              className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl border border-slate-700 shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Export CSV Dataset</span>
            </button>

            <button
              onClick={() => handleGenerateReport('PDF')}
              disabled={reportGenerating}
              className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Generate Regulatory PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
