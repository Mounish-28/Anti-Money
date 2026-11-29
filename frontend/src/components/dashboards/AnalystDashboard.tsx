import React, { useState, useEffect, useCallback } from 'react';
import { alertService, caseService } from '../../api/services';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Alert, AnalystSummaryMetrics, RecommendedAlertResponse } from '../../types';
import { RiskBadge } from '../common/RiskBadge';
import { RiskGauge } from '../common/RiskGauge';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  ShieldAlert,
  Flame,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Filter,
  RefreshCw,
  Search,
  CheckCheck,
  UserCheck,
  Zap,
  Layers,
  ChevronRight,
  X,
  Plus,
  ExternalLink,
  ChevronDown,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const AnalystDashboard: React.FC = () => {
  const { user } = useAuth();
  const { success, error, info } = useToast();

  // Metrics
  const [metrics, setMetrics] = useState<AnalystSummaryMetrics | null>(null);
  const [recommended, setRecommended] = useState<RecommendedAlertResponse | null>(null);
  
  // Alerts list state
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [totalAlerts, setTotalAlerts] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('New');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [assignedToMeOnly, setAssignedToMeOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Bulk Triage
  const [selectedAlertIds, setSelectedAlertIds] = useState<number[]>([]);

  // Single-Screen Fast Inspection Workspace / Drawer State
  const [activeAlertId, setActiveAlertId] = useState<number | null>(null);
  const [activeAlertDetail, setActiveAlertDetail] = useState<any | null>(null);
  const [drawerLoading, setDrawerLoading] = useState<boolean>(false);
  const [analystNote, setAnalystNote] = useState<string>('');

  const fetchAnalystData = async () => {
    setLoading(true);
    try {
      const [mRes, rRes, listRes] = await Promise.all([
        alertService.getMetricsSummary(),
        alertService.getRecommendedNext(),
        alertService.list({
          page,
          limit: 15,
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          severity: severityFilter === 'ALL' ? undefined : severityFilter,
          assigned_to: assignedToMeOnly ? user?.id : undefined,
          search: searchQuery ? searchQuery : undefined,
        }),
      ]);
      setMetrics(mRes);
      setRecommended(rRes);
      setAlerts(listRes.items);
      setTotalAlerts(listRes.total);
    } catch (err) {
      console.error('Error fetching analyst data:', err);
      error('Failed to load analyst triage queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalystData();
  }, [page, statusFilter, severityFilter, assignedToMeOnly, searchQuery]);

  // Load single alert detail in fast drawer
  const openAlertWorkspace = async (id: number) => {
    setActiveAlertId(id);
    setDrawerLoading(true);
    try {
      const detail = await alertService.getById(id);
      setActiveAlertDetail(detail);
    } catch (err) {
      console.error('Error fetching alert detail:', err);
      error('Could not load alert workspace');
    } finally {
      setDrawerLoading(false);
    }
  };

  const closeAlertWorkspace = () => {
    setActiveAlertId(null);
    setActiveAlertDetail(null);
  };

  // 1-Click Fast Decisions
  const handleQuickDecision = async (
    disposition: 'Reviewed' | 'Escalate' | 'False Positive',
    alertIdToUse?: number
  ) => {
    const targetId = alertIdToUse || activeAlertId;
    if (!targetId) return;

    try {
      if (disposition === 'Reviewed') {
        await alertService.updateStatus(targetId, { status: 'Resolved' });
        success('Alert Resolved', `Marked alert #${targetId} as reviewed and cleared.`);
      } else if (disposition === 'Escalate') {
        await alertService.updateStatus(targetId, { status: 'Escalated' });
        success('Alert Escalated', `Escalated alert #${targetId} to investigation team.`);
      } else if (disposition === 'False Positive') {
        await alertService.submitFeedback(targetId, {
          disposition: 'False Positive',
          comments: 'Classified as false positive during fast analyst triage.',
        });
        info('Feedback Recorded', `Alert #${targetId} logged as false positive for ML retraining.`);
      }

      // Update local state
      setAlerts((prev) => prev.filter((a) => a.id !== targetId));
      fetchAnalystData();

      // Auto-advance to next alert in queue if drawer is open
      const currentIndex = alerts.findIndex((a) => a.id === targetId);
      if (currentIndex >= 0 && currentIndex < alerts.length - 1) {
        const nextAlert = alerts[currentIndex + 1];
        openAlertWorkspace(nextAlert.id);
      } else {
        closeAlertWorkspace();
      }
    } catch (err: any) {
      error('Decision Failed', err?.response?.data?.detail || 'Could not process action');
    }
  };

  // Bulk Triage Actions
  const handleBulkAction = async (action: string) => {
    if (selectedAlertIds.length === 0) return;
    try {
      await alertService.bulkTriage({
        alert_ids: selectedAlertIds,
        action,
        assigned_to_id: action === 'ASSIGN' ? user?.id : undefined,
      });
      success('Bulk Triage Complete', `Applied ${action} to ${selectedAlertIds.length} alerts.`);
      setSelectedAlertIds([]);
      fetchAnalystData();
    } catch (err: any) {
      error('Bulk Action Failed', err?.response?.data?.detail);
    }
  };

  // Keyboard shortcut listener inside Analyst Workspace
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key.toLowerCase() === 'r' && activeAlertId) {
        handleQuickDecision('Reviewed');
      } else if (e.key.toLowerCase() === 'e' && activeAlertId) {
        handleQuickDecision('Escalate');
      } else if (e.key.toLowerCase() === 'f' && activeAlertId) {
        handleQuickDecision('False Positive');
      } else if (e.key.toLowerCase() === 'n' && recommended?.alert) {
        openAlertWorkspace(recommended.alert.id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeAlertId, alerts, recommended]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-950/80 text-blue-300 border border-blue-800/80">
              ALERT TRIAGE DESK
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Speed Target: &lt; 10 min / alert
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
            AML Alert Intelligence & Rapid Decision Workspace
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Prioritized queue with 1-click dispositions, explainable risk drivers, and single-screen inspection.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchAnalystData}
            title="Refresh queue"
            className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">New Alerts</p>
          <h3 className="text-xl font-bold font-mono text-white mt-1">{metrics?.new_alerts_count ?? '...'}</h3>
          <p className="text-[10px] text-blue-400 mt-0.5">Unassigned queue</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Critical Priority</p>
          <h3 className="text-xl font-bold font-mono text-rose-400 mt-1">{metrics?.critical_alerts_count ?? '...'}</h3>
          <p className="text-[10px] text-rose-400 mt-0.5">Immediate SLA</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">High Risk Alerts</p>
          <h3 className="text-xl font-bold font-mono text-orange-400 mt-1">{metrics?.high_risk_alerts_count ?? '...'}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Score &gt;= 70</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pending Review</p>
          <h3 className="text-xl font-bold font-mono text-amber-400 mt-1">{metrics?.pending_review_count ?? '...'}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">In triage</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Escalated Cases</p>
          <h3 className="text-xl font-bold font-mono text-indigo-400 mt-1">{metrics?.escalated_count ?? '...'}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">To investigation</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Avg Review Time</p>
          <h3 className="text-xl font-bold font-mono text-emerald-400 mt-1">{metrics?.avg_review_time_mins ?? 8.4} m</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Per decision</p>
        </div>
      </div>

      {/* RECOMMENDED NEXT ALERT HERO BANNER */}
      {recommended?.has_recommended && recommended.alert && (
        <div className="p-5 sm:p-6 rounded-2xl border border-rose-800/80 bg-gradient-to-r from-rose-950/40 via-slate-900/90 to-slate-900/70 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-5 animate-in fade-in duration-300">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white font-mono flex items-center gap-1 animate-pulse">
                <Flame className="w-3 h-3 fill-current" />
                {recommended.urgency_label || 'RECOMMENDED NEXT ALERT'}
              </span>
              <RiskBadge level={recommended.alert.severity as any} score={recommended.alert.risk_score} />
              <span className="text-xs text-slate-400 font-mono">
                {recommended.alert.alert_id} • {recommended.alert.customer_country}
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-extrabold text-white">
              {recommended.alert.alert_type} — {recommended.alert.customer_name}
            </h3>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="font-bold text-amber-400">
                Amount: {formatCurrency(recommended.alert.transaction_amount, recommended.alert.currency)}
              </span>
              <span>•</span>
              <span className="text-slate-400">
                Why suspicious: {recommended.why_suspicious?.join(', ') || 'Composite heuristic threshold breach'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => openAlertWorkspace(recommended.alert!.id)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all group"
            >
              <span>Triage In Single-Screen Workspace</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      )}

      {/* FILTER & QUEUE CONTROLS */}
      <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search alert ID, customer, rule..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            {['New', 'Investigating', 'Escalated', 'Resolved', 'ALL'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Severity selector */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
          >
            <option value="ALL">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {/* Assigned to me toggle */}
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-slate-950 px-3 py-2 rounded-xl border border-slate-800">
            <input
              type="checkbox"
              checked={assignedToMeOnly}
              onChange={(e) => setAssignedToMeOnly(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900"
            />
            <span>Assigned to me</span>
          </label>
        </div>

        {/* Bulk Triage Toolbar */}
        {selectedAlertIds.length > 0 && (
          <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
            <span className="text-slate-300 font-mono font-bold">{selectedAlertIds.length} selected</span>
            <button
              onClick={() => handleBulkAction('MARK_REVIEWED')}
              className="px-2.5 py-1 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 font-semibold rounded"
            >
              Mark Reviewed
            </button>
            <button
              onClick={() => handleBulkAction('ESCALATE')}
              className="px-2.5 py-1 bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold rounded"
            >
              Escalate
            </button>
            <button
              onClick={() => handleBulkAction('ASSIGN')}
              className="px-2.5 py-1 bg-blue-950/80 hover:bg-blue-900 border border-blue-800 text-blue-300 font-semibold rounded"
            >
              Assign to Me
            </button>
          </div>
        )}
      </div>

      {/* ALERTS QUEUE TABLE */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/70 text-slate-400 uppercase font-mono text-[10px]">
              <tr>
                <th className="py-3 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={selectedAlertIds.length === alerts.length && alerts.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedAlertIds(alerts.map((a) => a.id));
                      else setSelectedAlertIds([]);
                    }}
                    className="rounded border-slate-700 bg-slate-900"
                  />
                </th>
                <th className="py-3 px-3">Alert & Target</th>
                <th className="py-3 px-3">Risk Score</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-3">Age</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Assignee</th>
                <th className="py-3 px-3 text-right">Quick Triage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {alerts.map((a) => (
                <tr
                  key={a.id}
                  className={`hover:bg-slate-800/40 transition-colors cursor-pointer ${
                    activeAlertId === a.id ? 'bg-blue-950/30 border-l-2 border-blue-500' : ''
                  }`}
                  onClick={() => openAlertWorkspace(a.id)}
                >
                  <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedAlertIds.includes(a.id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedAlertIds([...selectedAlertIds, a.id]);
                        else setSelectedAlertIds(selectedAlertIds.filter((id) => id !== a.id));
                      }}
                      className="rounded border-slate-700 bg-slate-900"
                    />
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-400">{a.alert_id}</span>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.2 rounded">
                        {a.country}
                      </span>
                    </div>
                    <div className="font-bold text-white mt-0.5">{a.alert_type}</div>
                    <div className="text-[11px] text-slate-400">{a.customer_name}</div>
                  </td>
                  <td className="py-3 px-3">
                    <RiskBadge level={a.severity} score={a.risk_score} size="sm" />
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-white">
                    {formatCurrency(a.transaction_amount || 0, a.currency || 'USD')}
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-400 text-[11px]">
                    {a.age_hours ? `${a.age_hours}h ago` : 'Recent'}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        a.status === 'New'
                          ? 'bg-rose-950 text-rose-300 border-rose-800'
                          : a.status === 'Investigating'
                          ? 'bg-amber-950 text-amber-300 border-amber-800'
                          : a.status === 'Escalated'
                          ? 'bg-purple-950 text-purple-300 border-purple-800'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-300 font-mono text-[11px]">
                    {a.assignee_name || 'Unassigned'}
                  </td>
                  <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleQuickDecision('Reviewed', a.id)}
                        className="p-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 font-bold"
                        title="1-Click Reviewed (R)"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleQuickDecision('Escalate', a.id)}
                        className="p-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-bold"
                        title="1-Click Escalate (E)"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openAlertWorkspace(a.id)}
                        className="p-1.5 rounded-lg bg-blue-950/80 hover:bg-blue-900 border border-blue-800 text-blue-300 font-bold"
                        title="Open Fast Inspection Workspace"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SINGLE-SCREEN FAST INSPECTION WORKSPACE / SLIDE-OVER DRAWER */}
      {activeAlertId && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
          {/* Drawer Header */}
          <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-bold text-blue-400 bg-blue-950 px-2 py-0.5 rounded border border-blue-800">
                {activeAlertDetail?.alert_id || `ALT-${activeAlertId}`}
              </span>
              <h3 className="text-sm sm:text-base font-bold text-white truncate max-w-sm">
                {activeAlertDetail?.alert_type || 'Alert Triage Workspace'}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to={`/alerts/${activeAlertId}`}
                className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 p-1"
                title="Open Full Page Dossier"
              >
                <ExternalLink className="w-4 h-4" />
              </Link>
              <button
                onClick={closeAlertWorkspace}
                className="p-1 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {drawerLoading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs text-slate-400">Loading intelligence profile...</p>
              </div>
            ) : activeAlertDetail ? (
              <>
                {/* Top Risk & Customer Banner */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Target Customer</span>
                    <h4 className="text-base font-extrabold text-white">{activeAlertDetail.customer?.name}</h4>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      {activeAlertDetail.customer?.customer_id} • {activeAlertDetail.customer?.country_code} • {activeAlertDetail.customer?.occupation_industry || 'Commercial Services'}
                    </p>
                  </div>
                  <RiskGauge score={activeAlertDetail.risk_score} size={70} strokeWidth={6} showLabels={false} />
                </div>

                {/* Why This Alert is Suspicious (Explainability Block) */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 space-y-2">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Why This Alert is Suspicious (Explainable Drivers)</span>
                  </h4>
                  <div className="space-y-1.5">
                    {activeAlertDetail.why_suspicious?.map((f: any, idx: number) => (
                      <div key={idx} className="flex items-start justify-between text-xs py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">{f.factor}:</span>
                        <span className="font-semibold text-slate-200 text-right">{f.detail}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Duplicate / Related Alerts */}
                {activeAlertDetail.related_alerts?.length > 0 && (
                  <div className="p-4 rounded-xl border border-amber-800/50 bg-amber-950/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" />
                        <span>Related / Duplicate Alerts for Customer ({activeAlertDetail.related_alerts.length})</span>
                      </h4>
                    </div>
                    <div className="space-y-1">
                      {activeAlertDetail.related_alerts.map((ra: any) => (
                        <div key={ra.id} className="p-2 rounded bg-slate-900/80 flex items-center justify-between text-xs">
                          <span className="font-mono text-blue-400 font-bold">{ra.alert_id}</span>
                          <span className="text-slate-300 truncate max-w-[200px]">{ra.alert_type}</span>
                          <span className="text-amber-400 font-mono font-bold">{ra.risk_score}/100</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Transaction History Baseline */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Recent Customer Transactions Baseline
                  </h4>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {activeAlertDetail.recent_transactions?.map((tx: any) => (
                      <div key={tx.id} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-mono font-bold text-white">{formatCurrency(tx.amount, tx.currency)}</p>
                          <p className="text-[10px] text-slate-400">{tx.sender_name} → {tx.receiver_name}</p>
                        </div>
                        <span className="font-mono text-[10px] text-slate-400">{formatDate(tx.timestamp)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : null}
          </div>

          {/* 1-Click Fast Action Bar in Drawer Footer */}
          <div className="p-4 border-t border-slate-800 bg-slate-950 space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handleQuickDecision('Reviewed')}
                className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Reviewed (R)</span>
              </button>

              <button
                onClick={() => handleQuickDecision('Escalate')}
                className="py-2.5 px-3 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Escalate (E)</span>
              </button>

              <button
                onClick={() => handleQuickDecision('False Positive')}
                className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all"
              >
                <span>False Pos (F)</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-500 text-center font-mono">
              Press R (Reviewed) • E (Escalate) • F (False Positive) • Esc (Close)
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
