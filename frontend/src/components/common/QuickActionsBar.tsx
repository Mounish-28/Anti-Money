import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  Play,
  ShieldAlert,
  FolderPlus,
  FileText,
  Activity,
  Zap,
} from 'lucide-react';

interface QuickActionsBarProps {
  onOpenNewCaseModal?: () => void;
  onOpenTestSimulation?: () => void;
}

export const QuickActionsBar: React.FC<QuickActionsBarProps> = ({
  onOpenNewCaseModal,
  onOpenTestSimulation,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const isViewer = user?.role === 'Viewer';

  return (
    <div className="p-3 rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 shadow-lg">
      <div className="flex items-center gap-2 text-xs text-slate-300 font-bold uppercase tracking-wider">
        <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
        <span>Quick Workflows:</span>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          onClick={() => {
            if (onOpenTestSimulation) onOpenTestSimulation();
            else navigate('/live-detection');
          }}
          className="px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 hover:text-white font-semibold flex items-center gap-1.5 transition-all shadow-sm"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Live AML Sandbox</span>
        </button>

        <button
          onClick={() => navigate('/alerts')}
          className="px-3 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/50 text-rose-300 hover:text-white font-semibold flex items-center gap-1.5 transition-all shadow-sm"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Triage Open Alerts</span>
        </button>

        {!isViewer && (
          <button
            onClick={() => {
              if (onOpenNewCaseModal) onOpenNewCaseModal();
              else navigate('/investigations');
            }}
            className="px-3 py-1.5 rounded-xl bg-indigo-950/40 hover:bg-indigo-900/50 border border-indigo-800/50 text-indigo-300 hover:text-white font-semibold flex items-center gap-1.5 transition-all shadow-sm"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Open Investigation</span>
          </button>
        )}

        <button
          onClick={() => navigate('/reports')}
          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white font-semibold flex items-center gap-1.5 transition-all shadow-sm"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Regulatory SAR / Reports</span>
        </button>

        <button
          onClick={() => navigate('/network-analysis')}
          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white font-semibold flex items-center gap-1.5 transition-all shadow-sm"
        >
          <Activity className="w-3.5 h-3.5 text-blue-400" />
          <span>Graph Network Trace</span>
        </button>
      </div>
    </div>
  );
};
