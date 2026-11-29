import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { alertService } from '../../api/services';
import { Alert, FeedbackDisposition } from '../../types';
import { RiskBadge } from '../../components/common/RiskBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatDate, formatCurrency } from '../../utils/formatters';
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Layers,
  FileText,
} from 'lucide-react';

export const AlertDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [alert, setAlert] = useState<Alert | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Status Modal & Feedback
  const [statusUpdateOpen, setStatusUpdateOpen] = useState<boolean>(false);
  const [feedbackOpen, setFeedbackOpen] = useState<boolean>(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('Investigating');
  const [disposition, setDisposition] = useState<FeedbackDisposition>('True Positive');
  const [comments, setComments] = useState<string>('');
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchAlert = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await alertService.getById(id);
      setAlert(data);
      setSelectedStatus(data.status);
    } catch (err) {
      console.error('Error fetching alert detail:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlert();
  }, [id]);

  const handleUpdateStatus = async () => {
    if (!alert) return;
    setSubmitting(true);
    try {
      await alertService.updateStatus(alert.id, { status: selectedStatus });
      setStatusUpdateOpen(false);
      fetchAlert();
    } catch (err) {
      console.error('Error updating status:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alert) return;
    setSubmitting(true);
    try {
      await alertService.submitFeedback(alert.id, {
        disposition,
        comments,
        override_reason: overrideReason || undefined,
      });
      setFeedbackOpen(false);
      setComments('');
      setOverrideReason('');
      fetchAlert();
    } catch (err) {
      console.error('Error submitting feedback:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !alert) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-400">Loading Alert Triage Dossier...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back link */}
      <Link
        to="/alerts"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Alerts Queue</span>
      </Link>

      {/* Header Card */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="font-mono text-xs text-blue-400 font-bold">{alert.alert_id}</span>
            <RiskBadge level={alert.severity} score={alert.risk_score} />
            <StatusBadge status={alert.status} />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">{alert.alert_type}</h2>
          <p className="text-xs text-slate-400 mt-1">
            Triggered on <span className="text-slate-200 font-mono">{formatDate(alert.created_at)}</span> | Assignee:{' '}
            <strong className="text-white">{alert.assignee_name || 'Unassigned'}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setStatusUpdateOpen(true)}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all border border-slate-700"
          >
            Update Status
          </button>

          <button
            onClick={() => setFeedbackOpen(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-blue-600/30 flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Submit FP / TP Feedback</span>
          </button>
        </div>
      </div>

      {/* Alert Description & Evidence */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Executive Summary & Narrative
        </h3>
        <p className="text-sm text-slate-200 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800">
          {alert.description}
        </p>

        {/* Evidence Snapshot */}
        {alert.evidence_summary && (
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Corroborating Evidence Snapshot
            </h4>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-blue-300 overflow-x-auto">
              <pre>{JSON.stringify(alert.evidence_summary, null, 2)}</pre>
            </div>
          </div>
        )}
      </div>

      {/* Analyst Feedback Log */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-400" />
            <span>Analyst Feedback & Model Tuning History ({alert.feedbacks?.length || 0})</span>
          </h3>
        </div>

        <div className="space-y-3">
          {alert.feedbacks && alert.feedbacks.length > 0 ? (
            alert.feedbacks.map((fb) => (
              <div
                key={fb.id}
                className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{fb.analyst_name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        fb.disposition === 'False Positive'
                          ? 'bg-slate-800 text-slate-300 border-slate-700'
                          : 'bg-emerald-950/80 text-emerald-400 border-emerald-800'
                      }`}
                    >
                      {fb.disposition}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">{formatDate(fb.created_at)}</span>
                </div>
                <p className="text-xs text-slate-300">{fb.comments || 'No written commentary attached.'}</p>
                {fb.override_reason && (
                  <p className="text-[11px] text-amber-400 font-mono">
                    Threshold Adjustment: {fb.override_reason}
                  </p>
                )}
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400">No analyst feedback logged for this alert yet.</p>
          )}
        </div>
      </div>

      {/* Status Update Modal */}
      <Modal isOpen={statusUpdateOpen} onClose={() => setStatusUpdateOpen(false)} title="Update Alert Workflow Status">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
              Select New Workflow Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="New">New</option>
              <option value="Investigating">Investigating</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
              <option value="False Positive">False Positive</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setStatusUpdateOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdateStatus}
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold"
            >
              {submitting ? 'Saving...' : 'Confirm Update'}
            </button>
          </div>
        </div>
      </Modal>

      {/* False Positive / True Positive Feedback Modal */}
      <Modal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} title="Submit Analyst Feedback (Model Calibration)">
        <form onSubmit={handleSubmitFeedback} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
              Analyst Disposition
            </label>
            <select
              value={disposition}
              onChange={(e) => setDisposition(e.target.value as FeedbackDisposition)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="True Positive">True Positive (Confirmed Suspicious / Pattern Validated)</option>
              <option value="False Positive">False Positive (Benign Transaction / False Alarm)</option>
              <option value="Needs Investigation">Needs Investigation (Pending Further Counterparty Records)</option>
              <option value="Confirmed Suspicious">Confirmed Suspicious (Recommend SAR/STR Filing)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
              Investigation Findings & Rationale
            </label>
            <textarea
              required
              rows={3}
              placeholder="Detail reasons for disposition to calibrate future ML anomaly thresholds..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {disposition === 'False Positive' && (
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-300 mb-1.5">
                Model Threshold Override Category
              </label>
              <input
                type="text"
                placeholder="e.g. Legitimate Payroll Bulk Transfer, Routine Tax Season Surge"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFeedbackOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
