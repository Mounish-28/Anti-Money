import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { caseService, reportService } from '../../api/services';
import { InvestigationCase, CaseStatus } from '../../types';
import { RiskBadge } from '../../components/common/RiskBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  ArrowLeft,
  FileSearch,
  FileText,
  User,
  Clock,
  Plus,
  ShieldAlert,
  Send,
  Download,
  AlertCircle,
  Building,
} from 'lucide-react';

export const CaseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [caseItem, setCaseItem] = useState<InvestigationCase | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals
  const [noteModalOpen, setNoteModalOpen] = useState<boolean>(false);
  const [newNote, setNewNote] = useState<string>('');
  const [newNoteType, setNewNoteType] = useState<string>('General Note');
  const [statusModalOpen, setStatusModalOpen] = useState<boolean>(false);
  const [selectedStatus, setSelectedStatus] = useState<CaseStatus>('Under Investigation');
  const [selectedSarStatus, setSelectedSarStatus] = useState<string>('Draft');
  const [sarRef, setSarRef] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchCase = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await caseService.getById(id);
      setCaseItem(data);
      setSelectedStatus(data.status);
      setSelectedSarStatus(data.sar_filing_status);
      setSarRef(data.sar_reference_number || '');
    } catch (err) {
      console.error('Error fetching case:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCase();
  }, [id]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseItem || !newNote.trim()) return;
    setSubmitting(true);
    try {
      await caseService.addNote(caseItem.id, {
        note: newNote,
        note_type: newNoteType,
      });
      setNewNote('');
      setNoteModalOpen(false);
      fetchCase();
    } catch (err) {
      console.error('Error adding note:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!caseItem) return;
    setSubmitting(true);
    try {
      await caseService.update(caseItem.id, {
        status: selectedStatus,
        sar_filing_status: selectedSarStatus,
        sar_reference_number: sarRef || undefined,
      });
      setStatusModalOpen(false);
      fetchCase();
    } catch (err) {
      console.error('Error updating case:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !caseItem) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-400">Loading Case Dossier & Evidence Locker...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Back link */}
      <Link
        to="/investigations"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Case Management</span>
      </Link>

      {/* Case Header */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="font-mono text-xs text-indigo-400 font-bold">{caseItem.case_id}</span>
            <RiskBadge level={caseItem.risk_level} />
            <StatusBadge status={caseItem.status} />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">{caseItem.title}</h2>
          <p className="text-xs text-slate-400 mt-1">
            Target Entity: <strong className="text-white">{caseItem.customer_name}</strong> | Lead Investigator:{' '}
            <span className="text-slate-200">{caseItem.assignee_name || 'Unassigned'}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setStatusModalOpen(true)}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all border border-slate-700"
          >
            Update Status / SAR
          </button>

          <a
            href={reportService.getExportPdfUrl('SUSPICIOUS_TX')}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-600/30 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export SAR PDF</span>
          </a>
        </div>
      </div>

      {/* Case Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Total Flagged Volume
          </span>
          <span className="text-2xl font-extrabold font-mono text-white mt-1 block">
            {formatCurrency(caseItem.total_suspicious_amount)}
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Corroborated Transactions
          </span>
          <span className="text-2xl font-extrabold font-mono text-blue-400 mt-1 block">
            {caseItem.transaction_count} Items
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            FinCEN SAR Filing Status
          </span>
          <span className="text-lg font-bold text-amber-400 mt-1 block font-mono">
            {caseItem.sar_filing_status}
          </span>
          {caseItem.sar_reference_number && (
            <span className="text-[10px] text-slate-400 font-mono mt-1 block">
              Ref: {caseItem.sar_reference_number}
            </span>
          )}
        </div>
      </div>

      {/* Case Narrative & Evidence Locker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Narrative */}
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Case Narrative & Grounds for Suspicion
          </h3>
          <p className="text-xs text-slate-200 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            {caseItem.summary}
          </p>

          {caseItem.evidence_payload && (
            <div className="pt-2 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Evidence Locker Raw Metadata
              </h4>
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-indigo-300 overflow-x-auto">
                <pre>{JSON.stringify(caseItem.evidence_payload, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>

        {/* Investigator Notes Timeline */}
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" />
              <span>Investigator Notes ({caseItem.notes?.length || 0})</span>
            </h3>
            <button
              onClick={() => setNoteModalOpen(true)}
              className="px-3 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/40 rounded-lg text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Note</span>
            </button>
          </div>

          <div className="space-y-3">
            {caseItem.notes && caseItem.notes.length > 0 ? (
              caseItem.notes.map((n) => (
                <div key={n.id} className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/60 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{n.author_name}</span>
                    <span className="text-[10px] font-mono text-slate-400">{formatDate(n.created_at)}</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-indigo-300 border border-slate-800 inline-block">
                    {n.note_type}
                  </span>
                  <p className="text-xs text-slate-300 pt-1">{n.note}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400">No investigator notes added yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Add Note Modal */}
      <Modal isOpen={noteModalOpen} onClose={() => setNoteModalOpen(false)} title="Attach Investigator Note">
        <form onSubmit={handleAddNote} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">Note Category</label>
            <select
              value={newNoteType}
              onChange={(e) => setNewNoteType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="General Note">General Note</option>
              <option value="Evidence">Corroborated Evidence</option>
              <option value="Audit">Audit / Compliance Record</option>
              <option value="SAR Note">SAR Narrative Draft</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">Investigator Log</label>
            <textarea
              required
              rows={4}
              placeholder="Record forensic findings, counterparty subpoenas, or beneficial ownership notes..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setNoteModalOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold"
            >
              {submitting ? 'Saving...' : 'Add Note'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Status / SAR Modal */}
      <Modal isOpen={statusModalOpen} onClose={() => setStatusModalOpen(false)} title="Update Investigation & SAR Status">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">Investigation Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as CaseStatus)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="Open">Open</option>
              <option value="Under Investigation">Under Investigation</option>
              <option value="Escalated">Escalated</option>
              <option value="Confirmed Suspicious">Confirmed Suspicious</option>
              <option value="Closed">Closed</option>
              <option value="False Positive">False Positive</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">SAR Filing Status</label>
            <select
              value={selectedSarStatus}
              onChange={(e) => setSelectedSarStatus(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="Not Filed">Not Filed</option>
              <option value="Draft">Draft</option>
              <option value="Ready">Ready for Submission</option>
              <option value="Filed">Filed with Regulator</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">SAR Reference Number</label>
            <input
              type="text"
              placeholder="e.g. SAR-FINCEN-2026-9041"
              value={sarRef}
              onChange={(e) => setSarRef(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setStatusModalOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdateStatus}
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold"
            >
              {submitting ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
