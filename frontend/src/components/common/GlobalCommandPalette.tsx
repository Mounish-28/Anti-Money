import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchService } from '../../api/services';
import { UniversalSearchResult, SearchResultItem } from '../../types';
import {
  Search,
  Users,
  ShieldAlert,
  FolderGit2,
  Activity,
  UserCheck,
  CreditCard,
  X,
  ArrowRight,
  Command,
} from 'lucide-react';

interface GlobalCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GlobalCommandPalette: React.FC<GlobalCommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UniversalSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults(null);
    }
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await searchService.universalSearch(query.trim());
        setResults(data);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  // Global key listener for escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (item: SearchResultItem) => {
    onClose();
    navigate(item.link);
  };

  const renderSection = (
    title: string,
    items: SearchResultItem[],
    icon: React.ReactNode,
    badgeColor: string
  ) => {
    if (!items || items.length === 0) return null;

    return (
      <div className="space-y-1.5 py-2">
        <div className="flex items-center justify-between px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <div className="flex items-center gap-1.5">
            {icon}
            <span>{title}</span>
          </div>
          <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-mono ${badgeColor}`}>
            {items.length}
          </span>
        </div>
        <div className="space-y-1">
          {items.map((item, idx) => (
            <button
              key={`${item.type}-${item.id}-${idx}`}
              onClick={() => handleSelect(item)}
              className="w-full text-left flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-800/70 border border-transparent hover:border-slate-700/60 transition-all group"
            >
              <div className="min-w-0 flex-1 pr-2">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-white group-hover:text-blue-400 truncate">
                    {item.title}
                  </p>
                  {item.risk_score !== undefined && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.2 rounded font-mono ${
                        item.risk_score >= 75
                          ? 'bg-rose-950/80 text-rose-400 border border-rose-800/60'
                          : item.risk_score >= 50
                          ? 'bg-orange-950/80 text-orange-400 border border-orange-800/60'
                          : 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60'
                      }`}
                    >
                      {item.risk_score}/100
                    </span>
                  )}
                  {item.severity && (
                    <span className="text-[9px] uppercase font-bold text-slate-400 bg-slate-800 px-1 rounded">
                      {item.severity}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">{item.subtitle}</p>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-800 gap-3 bg-slate-950/60">
          <Search className="w-5 h-5 text-blue-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Customers, Accounts, Transactions, Alerts (ALT-...), Cases (CASE-...)..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          {loading && (
            <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin shrink-0"></div>
          )}
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
            <span>ESC</span>
          </div>
        </div>

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto p-3 divide-y divide-slate-800/60">
          {!query.trim() && (
            <div className="py-12 text-center text-slate-500 space-y-2">
              <Command className="w-8 h-8 mx-auto text-slate-600 opacity-60" />
              <p className="text-xs">Type anywhere to search cross-entity intelligence...</p>
              <div className="flex justify-center gap-2 text-[10px] text-slate-400 pt-1">
                <span className="bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700/50">Customers</span>
                <span className="bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700/50">Alerts</span>
                <span className="bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700/50">Cases</span>
                <span className="bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700/50">Transactions</span>
              </div>
            </div>
          )}

          {query.trim() && results && results.total_matches === 0 && !loading && (
            <div className="py-12 text-center text-slate-500 space-y-1">
              <p className="text-sm font-semibold text-slate-300">No matching entities found</p>
              <p className="text-xs text-slate-500">Try searching by Customer Name, Account Number, or Alert ID.</p>
            </div>
          )}

          {results && (
            <>
              {renderSection('Alerts', results.results.alerts, <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />, 'bg-rose-950 text-rose-300')}
              {renderSection('Investigation Cases', results.results.cases, <FolderGit2 className="w-3.5 h-3.5 text-indigo-400" />, 'bg-indigo-950 text-indigo-300')}
              {renderSection('Target Customers', results.results.customers, <Users className="w-3.5 h-3.5 text-amber-400" />, 'bg-amber-950 text-amber-300')}
              {renderSection('Accounts', results.results.accounts, <CreditCard className="w-3.5 h-3.5 text-emerald-400" />, 'bg-emerald-950 text-emerald-300')}
              {renderSection('Transactions', results.results.transactions, <Activity className="w-3.5 h-3.5 text-blue-400" />, 'bg-blue-950 text-blue-300')}
              {renderSection('System Users', results.results.users, <UserCheck className="w-3.5 h-3.5 text-purple-400" />, 'bg-purple-950 text-purple-300')}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <span>Tip: Press <kbd className="text-slate-300 bg-slate-800 px-1 rounded">Ctrl</kbd> + <kbd className="text-slate-300 bg-slate-800 px-1 rounded">K</kbd> anywhere</span>
          <span>{results ? `${results.total_matches} match(es)` : 'Global AML Intelligence Index'}</span>
        </div>
      </div>
    </div>
  );
};
