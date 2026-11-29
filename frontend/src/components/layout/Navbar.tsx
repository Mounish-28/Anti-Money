import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Menu, LogOut, Shield, Search, Keyboard, Command } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlobalCommandPalette } from '../common/GlobalCommandPalette';
import { NotificationDropdown } from '../common/NotificationDropdown';
import { KeyboardShortcutsModal } from '../common/KeyboardShortcutsModal';

interface NavbarProps {
  onOpenSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  // Global keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K or Cmd+K for command palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      // '?' for shortcuts modal (when not typing in an input)
      if (e.key === '?' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleBadgeColor = (role?: string) => {
    switch (role) {
      case 'Admin':
        return 'bg-purple-950/80 text-purple-300 border-purple-800/80';
      case 'AML Analyst':
        return 'bg-blue-950/80 text-blue-300 border-blue-800/80';
      case 'Investigator':
        return 'bg-amber-950/80 text-amber-300 border-amber-800/80';
      case 'Viewer':
      default:
        return 'bg-emerald-950/80 text-emerald-300 border-emerald-800/80';
    }
  };

  return (
    <>
      <header className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onOpenSidebar}
            className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Global Search Bar (Trigger for Ctrl+K) */}
          <button
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 text-xs text-slate-400 w-64 sm:w-80 transition-all text-left group"
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-blue-400 group-hover:text-blue-300" />
              <span className="truncate">Search intelligence (Ctrl + K)...</span>
            </div>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-400 font-bold">
              <Command className="w-2.5 h-2.5" /> K
            </kbd>
          </button>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Keyboard shortcuts helper button */}
          <button
            onClick={() => setIsShortcutsOpen(true)}
            title="Keyboard Shortcuts (?)"
            className="hidden sm:flex p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl transition-colors"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          {/* Real-time Notification Dropdown */}
          <NotificationDropdown />

          {/* Role Badge */}
          {user && (
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border shadow-sm ${getRoleBadgeColor(
                user.role
              )}`}
            >
              <Shield className="w-3 h-3" />
              {user.role}
            </span>
          )}

          {/* User profile info */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
            <div className="w-8 h-8 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-300 font-bold text-xs shadow-inner">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="hidden lg:block text-left">
              <p className="text-xs font-bold text-white leading-tight">{user?.full_name || 'AML User'}</p>
              <p className="text-[10px] text-slate-400 leading-tight font-mono">{user?.department || 'Compliance'}</p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 border border-transparent hover:border-rose-900/40 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Global Command Palette Modal */}
      <GlobalCommandPalette isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
    </>
  );
};
