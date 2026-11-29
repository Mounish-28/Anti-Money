import React from 'react';
import { X, Command, Keyboard } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcutGroups = [
    {
      category: 'Global Navigation',
      shortcuts: [
        { key: 'Ctrl + K', desc: 'Open Universal Intelligence Search' },
        { key: '?', desc: 'Open Keyboard Shortcuts Guide' },
        { key: 'Esc', desc: 'Close open modal, drawer, or search' },
      ],
    },
    {
      category: 'Alert Triage Workspace (Analyst)',
      shortcuts: [
        { key: 'J / ↓', desc: 'Select / Move to Next Alert in Queue' },
        { key: 'K / ↑', desc: 'Select / Move to Previous Alert' },
        { key: 'R', desc: '1-Click: Mark Current Alert as Reviewed' },
        { key: 'E', desc: '1-Click: Escalate Current Alert to Investigation' },
        { key: 'F', desc: '1-Click: Mark Current Alert as False Positive' },
        { key: 'N', desc: 'Auto-Open Next Recommended Priority Alert' },
      ],
    },
    {
      category: 'Investigator Workspace',
      shortcuts: [
        { key: 'I', desc: 'Focus Investigation Case Search & Filter' },
        { key: 'G', desc: 'Expand Multi-Entity Relationship Graph' },
        { key: 'S', desc: 'Generate Case Summary Report' },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-blue-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Keyboard Shortcuts Reference
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {shortcutGroups.map((group, idx) => (
            <div key={idx} className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                {group.category}
              </h4>
              <div className="space-y-1.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                {group.shortcuts.map((s, sIdx) => (
                  <div key={sIdx} className="flex items-center justify-between text-xs py-1">
                    <span className="text-slate-300">{s.desc}</span>
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-blue-300 font-mono font-bold text-[11px] shadow-sm">
                      {s.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/80 text-right">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md transition-all"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
