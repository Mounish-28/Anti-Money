import React, { useState, useEffect, useRef } from 'react';
import { caseService, reportService } from '../../api/services';
import { useToast } from '../../contexts/ToastContext';
import { InvestigationCase, InvestigatorSummaryMetrics, CaseEntityGraph, CaseTimelineEvent } from '../../types';
import { RiskBadge } from '../common/RiskBadge';
import { Modal } from '../common/Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  FolderGit2,
  FolderPlus,
  Network,
  Activity,
  FileCheck,
  Paperclip,
  Clock,
  Send,
  Download,
  Search,
  Filter,
  RefreshCw,
  AlertTriangle,
  ArrowRight,
  Maximize2,
  Eye,
  Shield,
  Layers,
  ChevronRight,
  FileText,
  Tag,
  Building,
  CreditCard,
  Laptop,
  Globe,
  User as UserIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const InvestigatorDashboard: React.FC = () => {
  const { success, error, info } = useToast();

  // Metrics & Cases
  const [metrics, setMetrics] = useState<InvestigatorSummaryMetrics | null>(null);
  const [cases, setCases] = useState<InvestigationCase[]>([]);
  const [totalCases, setTotalCases] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected Case for Deep Investigation Workspace
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  const [caseDetail, setCaseDetail] = useState<any | null>(null);
  const [entityGraph, setEntityGraph] = useState<CaseEntityGraph | null>(null);
  const [timeline, setTimeline] = useState<CaseTimelineEvent[]>([]);
  const [workspaceLoading, setWorkspaceLoading] = useState<boolean>(false);

  // Workspace sub-tab
  const [workspaceTab, setWorkspaceTab] = useState<'graph' | 'transactions' | 'evidence' | 'timeline' | 'summary'>('graph');

  // Evidence & Note inputs
  const [newNote, setNewNote] = useState('');
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [evidenceFormData, setEvidenceFormData] = useState({
    title: '',
    evidence_type: 'DOCUMENT',
    description: '',
    file_name: 'forensic_bank_trace.pdf',
    tags: 'Sanctions, FATF, Structuring',
  });

  // Create Case Modal
  const [createCaseModalOpen, setCreateCaseModalOpen] = useState(false);
  const [newCaseFormData, setNewCaseFormData] = useState({
    title: '',
    summary: '',
    customer_id: 1,
    risk_level: 'High',
    total_suspicious_amount: 85000.0,
  });

  const fetchInvestigatorData = async () => {
    setLoading(true);
    try {
      const [mRes, listRes] = await Promise.all([
        caseService.getMetricsSummary(),
        caseService.list({
          page,
          limit: 15,
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          risk_level: riskFilter === 'ALL' ? undefined : riskFilter,
          search: searchQuery ? searchQuery : undefined,
        }),
      ]);
      setMetrics(mRes);
      setCases(listRes.items);
      setTotalCases(listRes.total);

      // Auto select first case if none selected
      if (!selectedCaseId && listRes.items.length > 0) {
        loadCaseWorkspace(listRes.items[0].id);
      }
    } catch (err) {
      console.error('Error fetching investigator data:', err);
      error('Failed to load investigation cases');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvestigatorData();
  }, [page, statusFilter, riskFilter, searchQuery]);

  const loadCaseWorkspace = async (id: number) => {
    setSelectedCaseId(id);
    setWorkspaceLoading(true);
    try {
      const [detailRes, graphRes, timeRes] = await Promise.all([
        caseService.getById(id),
        caseService.getEntityGraph(id),
        caseService.getTimeline(id),
      ]);
      setCaseDetail(detailRes);
      setEntityGraph(graphRes);
      setTimeline(timeRes);
    } catch (err) {
      console.error('Error loading case workspace:', err);
      error('Failed to load investigation workspace');
    } finally {
      setWorkspaceLoading(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !selectedCaseId) return;
    try {
      await caseService.addNote(selectedCaseId, { note: newNote.trim(), note_type: 'Investigator Memo' });
      success('Note Added', 'Attached note to case audit trail.');
      setNewNote('');
      loadCaseWorkspace(selectedCaseId);
    } catch (err) {
      error('Failed to add case note');
    }
  };

  const handleAttachEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCaseId) return;
    try {
      await caseService.addEvidence(selectedCaseId, {
        ...evidenceFormData,
        tags: evidenceFormData.tags.split(',').map((t) => t.trim()),
      });
      success('Evidence Attached', `Added ${evidenceFormData.title} to case evidence locker.`);
      setEvidenceModalOpen(false);
      loadCaseWorkspace(selectedCaseId);
    } catch (err) {
      error('Failed to attach evidence');
    }
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await caseService.create(newCaseFormData);
      success('Investigation Opened', `Case ${res.case_id} registered in queue.`);
      setCreateCaseModalOpen(false);
      fetchInvestigatorData();
    } catch (err) {
      error('Failed to open investigation case');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-950/80 text-indigo-300 border border-indigo-800/80">
              DEEP FORENSIC INVESTIGATION HUB
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Entity Relationships & Case Intelligence
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
            Financial Crime Case Management & Network Forensics
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Trace multi-entity money laundering networks across customers, accounts, counterparties, and jurisdictions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchInvestigatorData}
            title="Refresh cases"
            className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setCreateCaseModalOpen(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Open New Case</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Open Cases</p>
          <h3 className="text-xl font-bold font-mono text-white mt-1">{metrics?.open_investigations_count ?? '...'}</h3>
          <p className="text-[10px] text-indigo-400 mt-0.5">Active dossier</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">High Priority</p>
          <h3 className="text-xl font-bold font-mono text-rose-400 mt-1">{metrics?.high_priority_cases_count ?? '...'}</h3>
          <p className="text-[10px] text-rose-400 mt-0.5">Critical risk level</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Overdue Cases</p>
          <h3 className="text-xl font-bold font-mono text-amber-400 mt-1">{metrics?.overdue_cases_count ?? '...'}</h3>
          <p className="text-[10px] text-amber-400 mt-0.5">&gt; 14 days SLA</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Escalated</p>
          <h3 className="text-xl font-bold font-mono text-purple-400 mt-1">{metrics?.escalated_cases_count ?? '...'}</h3>
          <p className="text-[10px] text-purple-400 mt-0.5">Executive review</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">In Triage Review</p>
          <h3 className="text-xl font-bold font-mono text-blue-400 mt-1">{metrics?.cases_awaiting_review_count ?? '...'}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Gathering evidence</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Closed & Disposed</p>
          <h3 className="text-xl font-bold font-mono text-emerald-400 mt-1">{metrics?.closed_cases_count ?? '...'}</h3>
          <p className="text-[10px] text-emerald-400 mt-0.5">SAR filed / cleared</p>
        </div>
      </div>

      {/* Main Two-Column Layout: Left Case Queue (4 cols) & Right Deep Workspace (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Cases Queue List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="p-3.5 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Investigation Queue ({totalCases})
              </h3>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search case ID, customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            {/* Status Filter */}
            <div className="flex gap-1 overflow-x-auto pb-1 text-[11px]">
              {['ALL', 'Open', 'Under Investigation', 'Escalated'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap transition-all ${
                    statusFilter === st
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Cases Scrollable List */}
          <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
            {cases.map((c) => (
              <div
                key={c.id}
                onClick={() => loadCaseWorkspace(c.id)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left space-y-2 ${
                  selectedCaseId === c.id
                    ? 'border-indigo-500 bg-indigo-950/20 shadow-lg shadow-indigo-950/40'
                    : 'border-slate-800 bg-slate-900/60 hover:bg-slate-800/50 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-indigo-400">{c.case_id}</span>
                    <h4 className="text-xs font-bold text-white line-clamp-1 mt-0.5">{c.title}</h4>
                  </div>
                  <RiskBadge level={c.risk_level} size="sm" />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Target: <strong className="text-slate-200">{c.customer_name}</strong></span>
                  <span className="font-mono text-amber-400 font-bold">
                    {formatCurrency(c.total_suspicious_amount)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-[10px]">
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-bold border ${
                      c.is_overdue
                        ? 'bg-rose-950 text-rose-300 border-rose-800'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {c.status} {c.is_overdue ? '• OVERDUE' : ''}
                  </span>
                  <span className="text-slate-500 font-mono">Assignee: {c.assignee_name}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Deep Forensic Workspace (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {workspaceLoading ? (
            <div className="p-20 rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs text-slate-400">Loading forensic case workspace...</p>
            </div>
          ) : caseDetail ? (
            <div className="p-5 sm:p-6 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-2xl space-y-5">
              {/* Case Header Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
                      {caseDetail.case_id}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">SAR: {caseDetail.sar_filing_status}</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-white mt-1">{caseDetail.title}</h2>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{caseDetail.summary}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setEvidenceModalOpen(true)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl border border-slate-700 flex items-center gap-1.5"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>Attach Evidence</span>
                  </button>
                  <Link
                    to={`/investigations/${caseDetail.id}`}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1"
                  >
                    <span>Full Dossier</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Workspace Navigation Subtabs */}
              <div className="flex gap-2 border-b border-slate-800 pb-2 overflow-x-auto text-xs">
                {[
                  { id: 'graph', label: 'Multi-Entity Relationship Graph', icon: <Network className="w-3.5 h-3.5" /> },
                  { id: 'transactions', label: `Transactions (${caseDetail.transactions?.length || 0})`, icon: <Activity className="w-3.5 h-3.5" /> },
                  { id: 'evidence', label: `Evidence Locker (${caseDetail.evidence_items?.length || 0})`, icon: <FileCheck className="w-3.5 h-3.5" /> },
                  { id: 'timeline', label: `Case Timeline (${timeline.length})`, icon: <Clock className="w-3.5 h-3.5" /> },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setWorkspaceTab(tab.id as any)}
                    className={`px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                      workspaceTab === tab.id
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* TAB CONTENT: ENTITY GRAPH */}
              {workspaceTab === 'graph' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 min-h-[380px] flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white uppercase tracking-wider">Forensic Entity Topologies</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {entityGraph?.nodes.length || 0} nodes • {entityGraph?.links.length || 0} connections
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span> Customer</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Account</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500"></span> Beneficiary</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500"></span> Device/IP</span>
                      </div>
                    </div>

                    {/* Interactive Node Cards Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {entityGraph?.nodes.map((node) => (
                        <div
                          key={node.id}
                          className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500 transition-colors space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded font-mono ${
                                node.type === 'customer'
                                  ? 'bg-blue-950 text-blue-300 border border-blue-800'
                                  : node.type === 'account'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                  : node.type === 'beneficiary'
                                  ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                  : 'bg-purple-950 text-purple-300 border border-purple-800'
                              }`}
                            >
                              {node.type}
                            </span>
                            {node.risk_score && (
                              <span className="font-mono text-[10px] text-amber-400 font-bold">{node.risk_score}/100</span>
                            )}
                          </div>
                          <h4 className="text-xs font-bold text-white truncate">{node.label}</h4>
                          <p className="text-[10px] text-slate-400 line-clamp-2">{node.details}</p>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Flow: Inbound <strong>${caseDetail.inbound_volume?.toLocaleString()}</strong> • Outbound <strong>${caseDetail.outbound_volume?.toLocaleString()}</strong></span>
                      <Link to={`/network-analysis`} className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1">
                        <span>Open 3D Canvas Visualizer</span>
                        <Maximize2 className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB CONTENT: TRANSACTIONS FLOW */}
              {workspaceTab === 'transactions' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-800/50">
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Inbound Volume</p>
                      <p className="text-lg font-mono font-bold text-emerald-400 mt-0.5">
                        ${caseDetail.inbound_volume?.toLocaleString() || 0}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-800/50">
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Outbound Volume</p>
                      <p className="text-lg font-mono font-bold text-rose-400 mt-0.5">
                        ${caseDetail.outbound_volume?.toLocaleString() || 0}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-slate-400 uppercase font-mono text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3">Transaction ID</th>
                          <th className="py-2.5 px-3">Sender → Receiver</th>
                          <th className="py-2.5 px-3">Amount</th>
                          <th className="py-2.5 px-3">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {caseDetail.transactions?.map((tx: any) => (
                          <tr key={tx.id} className="hover:bg-slate-900/50">
                            <td className="py-2.5 px-3 font-mono text-blue-400">{tx.transaction_id}</td>
                            <td className="py-2.5 px-3 text-slate-300">
                              {tx.sender_name} → {tx.receiver_name}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-white">
                              {formatCurrency(tx.amount, tx.currency)}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-400">{formatDate(tx.timestamp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB CONTENT: EVIDENCE LOCKER */}
              {workspaceTab === 'evidence' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {caseDetail.evidence_items?.map((ev: any) => (
                      <div key={ev.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold text-amber-400 bg-amber-950 px-2 py-0.5 rounded">
                            {ev.evidence_type}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">{ev.id}</span>
                        </div>
                        <h4 className="text-xs font-bold text-white">{ev.title}</h4>
                        <p className="text-[11px] text-slate-400">{ev.description}</p>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[10px] text-slate-500 font-mono">
                          <span>Attached by: {ev.added_by}</span>
                          <span className="text-blue-400 font-bold">{ev.file_name}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB CONTENT: CHRONOLOGICAL CASE TIMELINE */}
              {workspaceTab === 'timeline' && (
                <div className="space-y-3 p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="space-y-4 relative before:absolute before:inset-0 before:left-3 before:w-0.5 before:bg-slate-800">
                    {timeline.map((ev, idx) => (
                      <div key={idx} className="relative pl-7 space-y-0.5 text-xs">
                        <div className="absolute left-1.5 top-1 w-3.5 h-3.5 rounded-full bg-indigo-600 border-2 border-slate-900 shadow"></div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{ev.title}</span>
                          <span className="text-[10px] text-slate-500 font-mono">{formatDate(ev.timestamp)}</span>
                        </div>
                        <p className="text-[11px] text-slate-400">{ev.description}</p>
                        <span className="text-[10px] text-indigo-400 font-mono">Actor: {ev.actor}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Investigator Memo / Note Input */}
              <form onSubmit={handleAddNote} className="pt-3 border-t border-slate-800 flex gap-2">
                <input
                  type="text"
                  placeholder="Record an investigation finding or SAR note..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Add Note</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="p-20 rounded-2xl border border-slate-800 bg-slate-900/70 text-center text-slate-400 text-xs">
              Select a case from the queue to start forensics.
            </div>
          )}
        </div>
      </div>

      {/* ATTACH EVIDENCE MODAL */}
      <Modal
        isOpen={evidenceModalOpen}
        onClose={() => setEvidenceModalOpen(false)}
        title="Attach Evidence to Case Locker"
      >
        <form onSubmit={handleAttachEvidence} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Evidence Title</label>
            <input
              type="text"
              required
              placeholder="e.g., SWIFT MT103 Trace Report"
              value={evidenceFormData.title}
              onChange={(e) => setEvidenceFormData({ ...evidenceFormData, title: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Evidence Type</label>
              <select
                value={evidenceFormData.evidence_type}
                onChange={(e) => setEvidenceFormData({ ...evidenceFormData, evidence_type: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none"
              >
                <option value="DOCUMENT">Document / Bank Statement</option>
                <option value="TRANSACTION_TRACE">Ledger Trace</option>
                <option value="IP_LOG">IP / Proxy Audit</option>
                <option value="SANCTION_MATCH">Sanctions Match Record</option>
                <option value="DEVICE_FINGERPRINT">Device Fingerprint</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">File Name</label>
              <input
                type="text"
                value={evidenceFormData.file_name}
                onChange={(e) => setEvidenceFormData({ ...evidenceFormData, file_name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Forensic Description</label>
            <textarea
              rows={3}
              required
              placeholder="Key findings and nexus to money laundering topology..."
              value={evidenceFormData.description}
              onChange={(e) => setEvidenceFormData({ ...evidenceFormData, description: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Tags (comma separated)</label>
            <input
              type="text"
              placeholder="FATF, Layering, BVI Shell"
              value={evidenceFormData.tags}
              onChange={(e) => setEvidenceFormData({ ...evidenceFormData, tags: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEvidenceModalOpen(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-md"
            >
              Save to Evidence Locker
            </button>
          </div>
        </form>
      </Modal>

      {/* CREATE CASE MODAL */}
      <Modal
        isOpen={createCaseModalOpen}
        onClose={() => setCreateCaseModalOpen(false)}
        title="Open New Forensic Investigation"
      >
        <form onSubmit={handleCreateCase} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Case Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Investigation into Offshore Structuring Scheme"
              value={newCaseFormData.title}
              onChange={(e) => setNewCaseFormData({ ...newCaseFormData, title: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Case Executive Summary</label>
            <textarea
              rows={3}
              required
              placeholder="Summary of suspicious typologies and identified ring counterparties..."
              value={newCaseFormData.summary}
              onChange={(e) => setNewCaseFormData({ ...newCaseFormData, summary: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Risk Level</label>
              <select
                value={newCaseFormData.risk_level}
                onChange={(e) => setNewCaseFormData({ ...newCaseFormData, risk_level: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Total Flagged Volume ($)</label>
              <input
                type="number"
                value={newCaseFormData.total_suspicious_amount}
                onChange={(e) => setNewCaseFormData({ ...newCaseFormData, total_suspicious_amount: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateCaseModalOpen(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-md"
            >
              Open Investigation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
