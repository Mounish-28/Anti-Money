import React, { useState, useEffect } from 'react';
import { adminService } from '../../api/services';
import { useToast } from '../../contexts/ToastContext';
import { User, DetectionRule, RuleEffectivenessStat, SystemHealthMetrics } from '../../types';
import { MetricCard } from '../common/MetricCard';
import { Modal } from '../common/Modal';
import { CardSkeleton, TableSkeleton } from '../common/SkeletonLoader';
import {
  Users,
  Shield,
  Sliders,
  Activity,
  FileText,
  Settings,
  UserPlus,
  Edit2,
  Trash2,
  KeyRound,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  Download,
  Filter,
  Check,
  Server,
  Database,
  Cpu,
  Layers,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { success, error, info } = useToast();
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'permissions' | 'rules' | 'monitoring' | 'audit' | 'config'>('overview');
  
  // Data states
  const [health, setHealth] = useState<SystemHealthMetrics | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [rules, setRules] = useState<DetectionRule[]>([]);
  const [ruleStats, setRuleStats] = useState<RuleEffectivenessStat[]>([]);
  const [permissions, setPermissions] = useState<Record<string, Record<string, boolean>>>({});
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [config, setConfig] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState<boolean>(true);

  // User management modal states
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userFormData, setUserFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: 'Password123!',
    role: 'AML Analyst',
    department: 'Financial Crime Compliance',
    is_active: true,
  });

  // Bulk user selection
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');

  // Rule edit modal states
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<DetectionRule | null>(null);
  const [ruleFormData, setRuleFormData] = useState({
    rule_code: '',
    name: '',
    description: '',
    category: 'Threshold',
    severity: 'High',
    weight: 25.0,
    is_active: true,
  });

  // Audit filter state
  const [auditSearch, setAuditSearch] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [hRes, uRes, rRes, rStatsRes, pRes, aRes, cRes] = await Promise.all([
        adminService.getSystemHealth(),
        adminService.getUsers(),
        adminService.getRules(),
        adminService.getRulesStats(),
        adminService.getPermissions(),
        adminService.getAuditLogs(),
        adminService.getConfig(),
      ]);
      setHealth(hRes);
      setUsers(uRes);
      setRules(rRes);
      setRuleStats(rStatsRes);
      setPermissions(pRes);
      setAuditLogs(aRes);
      setConfig(cRes);
    } catch (err) {
      console.error('Error fetching admin data:', err);
      error('Failed to load system control metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  // User Management Actions
  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setUserFormData({
      username: '',
      email: '',
      full_name: '',
      password: 'Password123!',
      role: 'AML Analyst',
      department: 'Financial Crime Compliance',
      is_active: true,
    });
    setUserModalOpen(true);
  };

  const handleOpenEditUser = (u: User) => {
    setEditingUser(u);
    setUserFormData({
      username: u.username,
      email: u.email,
      full_name: u.full_name,
      password: '',
      role: u.role,
      department: u.department || 'Financial Crime Compliance',
      is_active: u.is_active,
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        const payload: any = {
          email: userFormData.email,
          full_name: userFormData.full_name,
          role: userFormData.role,
          department: userFormData.department,
          is_active: userFormData.is_active,
        };
        if (userFormData.password) payload.password = userFormData.password;

        const updated = await adminService.updateUser(editingUser.id, payload);
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        success('User Profile Updated', `Modified user @${updated.username}`);
      } else {
        const created = await adminService.createUser(userFormData);
        setUsers((prev) => [...prev, created]);
        success('User Created Successfully', `Created compliance account for @${created.username}`);
      }
      setUserModalOpen(false);
    } catch (err: any) {
      error('User Operation Failed', err?.response?.data?.detail || 'Validation error');
    }
  };

  const handleToggleUserActive = async (u: User) => {
    try {
      const updated = await adminService.updateUser(u.id, { is_active: !u.is_active });
      setUsers((prev) => prev.map((item) => (item.id === u.id ? updated : item)));
      success(
        updated.is_active ? 'User Activated' : 'User Deactivated',
        `Account @${u.username} status is now ${updated.is_active ? 'Active' : 'Disabled'}`
      );
    } catch (err: any) {
      error('Failed to change user status', err?.response?.data?.detail);
    }
  };

  const handleBulkUserAction = async (action: 'ENABLE' | 'DISABLE' | 'CHANGE_ROLE', newRole?: string) => {
    if (selectedUserIds.length === 0) return;
    try {
      await adminService.bulkUserAction({
        user_ids: selectedUserIds,
        action,
        new_role: newRole,
      });
      success('Bulk Action Completed', `Applied ${action} to ${selectedUserIds.length} user accounts`);
      setSelectedUserIds([]);
      const updatedUsers = await adminService.getUsers();
      setUsers(updatedUsers);
    } catch (err: any) {
      error('Bulk Action Failed', err?.response?.data?.detail);
    }
  };

  // Rule actions
  const handleToggleRule = async (rule: DetectionRule) => {
    try {
      const updated = await adminService.updateRule(rule.id, { is_active: !rule.is_active });
      setRules((prev) => prev.map((r) => (r.id === rule.id ? updated : r)));
      success(
        updated.is_active ? 'Detection Rule Enabled' : 'Detection Rule Disabled',
        `Rule ${rule.rule_code} is now ${updated.is_active ? 'active' : 'inactive'}`
      );
    } catch (err: any) {
      error('Failed to toggle rule', err?.response?.data?.detail);
    }
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRule) {
        const updated = await adminService.updateRule(editingRule.id, ruleFormData);
        setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        success('Detection Rule Updated', `Updated thresholds for ${updated.rule_code}`);
      } else {
        const created = await adminService.createRule(ruleFormData);
        setRules((prev) => [...prev, created]);
        success('Rule Created', `Added rule ${created.rule_code}`);
      }
      setRuleModalOpen(false);
    } catch (err: any) {
      error('Rule Configuration Failed', err?.response?.data?.detail);
    }
  };

  // Permissions toggle
  const handleTogglePermission = async (role: string, permKey: string) => {
    const currentVal = permissions[role]?.[permKey] ?? false;
    const updatedRolePerms = { ...permissions[role], [permKey]: !currentVal };
    const newMatrix = { ...permissions, [role]: updatedRolePerms };
    setPermissions(newMatrix);
    try {
      await adminService.updatePermissions(newMatrix);
      info('Permission Matrix Updated', `${role} -> ${permKey}: ${!currentVal ? 'Granted' : 'Revoked'}`);
    } catch (err) {
      error('Failed to update permission matrix');
    }
  };

  // Configuration update
  const handleSaveConfig = async () => {
    try {
      await adminService.updateConfig(config);
      success('System Settings Saved', 'Centralized risk thresholds and policy parameters updated.');
    } catch (err) {
      error('Failed to save system settings');
    }
  };

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.full_name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  // Filtered audit logs
  const filteredAuditLogs = auditLogs.filter((log) => {
    const matchesSearch =
      log.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
      (log.details && log.details.toLowerCase().includes(auditSearch.toLowerCase())) ||
      (log.resource_id && log.resource_id.toLowerCase().includes(auditSearch.toLowerCase()));
    const matchesAction = auditActionFilter === 'ALL' || log.action === auditActionFilter;
    return matchesSearch && matchesAction;
  });

  const analystCount = users.filter((u) => u.role === 'AML Analyst').length;
  const investigatorCount = users.filter((u) => u.role === 'Investigator').length;
  const viewerCount = users.filter((u) => u.role === 'Viewer').length;
  const activeUserCount = users.filter((u) => u.is_active).length;

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-950/80 text-purple-300 border border-purple-800/80">
              SYSTEM CONTROL CONSOLE
            </span>
            <span className="text-xs text-emerald-400 flex items-center gap-1 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {health?.api_health || 'OPTIMAL'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
            Enterprise Administration & System Governance
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Manage compliance personnel, RBAC matrix, rule effectiveness, and system health.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchAdminData}
            title="Refresh metrics"
            className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreateUser}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create User</span>
          </button>
        </div>
      </div>

      {/* Top System Health KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Users</p>
          <h3 className="text-xl font-bold font-mono text-white mt-1">{users.length}</h3>
          <p className="text-[10px] text-emerald-400 mt-0.5">{activeUserCount} Active accounts</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">AML Analysts</p>
          <h3 className="text-xl font-bold font-mono text-blue-400 mt-1">{analystCount}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Triage queue</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Investigators</p>
          <h3 className="text-xl font-bold font-mono text-amber-400 mt-1">{investigatorCount}</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Case managers</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pending Alerts</p>
          <h3 className="text-xl font-bold font-mono text-rose-400 mt-1">
            {health?.processing_queue.pending_alerts_backlog ?? '...'}
          </h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Awaiting decision</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Cases</p>
          <h3 className="text-xl font-bold font-mono text-indigo-400 mt-1">
            {health?.processing_queue.active_investigations ?? '...'}
          </h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Under investigation</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">DB Latency</p>
          <h3 className="text-xl font-bold font-mono text-emerald-400 mt-1">
            {health?.database_latency_ms ?? 1.2} ms
          </h3>
          <p className="text-[10px] text-slate-400 mt-0.5">WAL high-speed mode</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 gap-2 overflow-x-auto pb-1">
        {[
          { id: 'overview', label: 'System Overview', icon: <Activity className="w-4 h-4" /> },
          { id: 'users', label: `User Management (${users.length})`, icon: <Users className="w-4 h-4" /> },
          { id: 'permissions', label: 'Role & Permission Matrix', icon: <Shield className="w-4 h-4" /> },
          { id: 'rules', label: `Detection Rules (${rules.length})`, icon: <Sliders className="w-4 h-4" /> },
          { id: 'monitoring', label: 'System Health & Queues', icon: <Server className="w-4 h-4" /> },
          { id: 'audit', label: 'Audit Trail Logs', icon: <FileText className="w-4 h-4" /> },
          { id: 'config', label: 'Configuration Center', icon: <Settings className="w-4 h-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* System Status Summary */}
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Surveillance Infrastructure</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800/80">
                  HEALTHY
                </span>
              </div>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">System Uptime</span>
                  <span className="font-mono text-white font-bold">{health?.uptime || 'Active'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Database Storage</span>
                  <span className="font-mono text-white font-bold">{health?.database_size_mb || 12.5} MB (SQLite WAL)</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Throughput Capacity</span>
                  <span className="font-mono text-emerald-400 font-bold">450 tx/sec</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Active Rules Count</span>
                  <span className="font-mono text-blue-400 font-bold">{rules.filter((r) => r.is_active).length} / {rules.length}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-400">Total Transactions Ingested</span>
                  <span className="font-mono text-white font-bold">{health?.processing_queue.total_transactions_ingested.toLocaleString() || '20,500'}</span>
                </div>
              </div>
            </div>

            {/* Live Integration Status */}
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Active Regulatory Integrations</h3>
              <div className="space-y-3">
                {(health?.active_integrations || [
                  { name: 'Core Banking Swift/UPI Feed', status: 'CONNECTED', latency_ms: 12 },
                  { name: 'FATF & Sanctions Watchlist Hub', status: 'CONNECTED', latency_ms: 18 },
                  { name: 'FIU-IND Regulatory Gateway', status: 'CONNECTED', latency_ms: 25 },
                  { name: 'IsolationForest ML Engine', status: 'CONNECTED', latency_ms: 4 },
                ]).map((intg, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <h4 className="font-bold text-white">{intg.name}</h4>
                      <p className="text-[10px] text-slate-400 font-mono">Response: {intg.latency_ms} ms</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 font-mono">
                      {intg.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Admin Actions */}
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Quick Management Actions</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setActiveTab('users')}
                  className="w-full p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left text-xs font-semibold text-white flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-400" />
                    <span>Manage User Accounts & Roles</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">{users.length} users</span>
                </button>

                <button
                  onClick={() => setActiveTab('permissions')}
                  className="w-full p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left text-xs font-semibold text-white flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-purple-400" />
                    <span>Edit Role Permissions Matrix</span>
                  </div>
                  <span className="text-[10px] text-purple-400 font-mono">4 roles</span>
                </button>

                <button
                  onClick={() => setActiveTab('rules')}
                  className="w-full p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left text-xs font-semibold text-white flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-amber-400" />
                    <span>Review Rule Performance & FPR</span>
                  </div>
                  <span className="text-[10px] text-amber-400 font-mono">{rules.length} rules</span>
                </button>

                <button
                  onClick={() => setActiveTab('audit')}
                  className="w-full p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left text-xs font-semibold text-white flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>Inspect Security Audit Logs</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Latest trail</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* Controls bar */}
          <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[240px]">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search user, email, department..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="ALL">All Roles</option>
                <option value="Admin">Admin</option>
                <option value="AML Analyst">AML Analyst</option>
                <option value="Investigator">Investigator</option>
                <option value="Viewer">Viewer</option>
              </select>
            </div>

            {/* Bulk actions toolbar */}
            {selectedUserIds.length > 0 && (
              <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
                <span className="text-slate-300 font-mono font-bold">{selectedUserIds.length} selected</span>
                <button
                  onClick={() => handleBulkUserAction('ENABLE')}
                  className="px-2.5 py-1 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 font-semibold rounded"
                >
                  Activate
                </button>
                <button
                  onClick={() => handleBulkUserAction('DISABLE')}
                  className="px-2.5 py-1 bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold rounded"
                >
                  Disable
                </button>
              </div>
            )}
          </div>

          {/* Users Table */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/70 text-slate-400 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="py-3 px-3 w-8">
                      <input
                        type="checkbox"
                        checked={selectedUserIds.length === filteredUsers.length && filteredUsers.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedUserIds(filteredUsers.map((u) => u.id));
                          else setSelectedUserIds([]);
                        }}
                        className="rounded border-slate-700 bg-slate-900"
                      />
                    </th>
                    <th className="py-3 px-3">User</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedUserIds.includes(u.id)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedUserIds([...selectedUserIds, u.id]);
                            else setSelectedUserIds(selectedUserIds.filter((id) => id !== u.id));
                          }}
                          className="rounded border-slate-700 bg-slate-900"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-white">{u.full_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">@{u.username} • {u.email}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            u.role === 'Admin'
                              ? 'bg-purple-950 text-purple-300 border-purple-800'
                              : u.role === 'AML Analyst'
                              ? 'bg-blue-950 text-blue-300 border-blue-800'
                              : u.role === 'Investigator'
                              ? 'bg-amber-950 text-amber-300 border-amber-800'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-300">{u.department || 'Compliance'}</td>
                      <td className="py-3 px-3">
                        <button
                          onClick={() => handleToggleUserActive(u)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 transition-all ${
                            u.is_active
                              ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800'
                              : 'bg-rose-950/80 text-rose-400 border-rose-800'
                          }`}
                        >
                          {u.is_active ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          <span>{u.is_active ? 'Active' : 'Disabled'}</span>
                        </button>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEditUser(u)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                            title="Edit User"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ROLE & PERMISSION MATRIX */}
      {activeTab === 'permissions' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Enterprise Role Permission Matrix</h3>
              <p className="text-xs text-slate-400 mt-1">
                Configure fine-grained capability flags for each compliance persona.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-800 rounded-xl overflow-hidden">
                <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Permission Capability</th>
                    <th className="py-3 px-4 text-center">Admin</th>
                    <th className="py-3 px-4 text-center">AML Analyst</th>
                    <th className="py-3 px-4 text-center">Investigator</th>
                    <th className="py-3 px-4 text-center">Viewer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 bg-slate-900/50">
                  {[
                    { key: 'view', label: 'View Surveillance Dashboards & Reports', desc: 'Read-only access to monitoring data' },
                    { key: 'create', label: 'Create Alerts, Cases, and Notes', desc: 'Can file initial triage records' },
                    { key: 'edit', label: 'Modify Case Details & Customer KYC', desc: 'Update suspect dossiers' },
                    { key: 'assign', label: 'Assign & Reassign Queue Items', desc: 'Workflow dispatch capabilities' },
                    { key: 'investigate', label: 'Run Graph Analytics & Evidence Trace', desc: 'Deep forensic capabilities' },
                    { key: 'approve', label: 'Approve & Submit SAR Filings to FIU', desc: 'Regulatory sign-off authority' },
                    { key: 'export', label: 'Export Data (CSV / Excel / PDF)', desc: 'Download compliance artifacts' },
                    { key: 'manage_users', label: 'Create & Manage System Users', desc: 'User provisioning control' },
                    { key: 'manage_rules', label: 'Configure AML Rules & Thresholds', desc: 'Detection pipeline tuning' },
                    { key: 'manage_settings', label: 'System Configuration & Retention', desc: 'Global platform settings' },
                  ].map((perm) => (
                    <tr key={perm.key} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-white">{perm.label}</div>
                        <div className="text-[11px] text-slate-400">{perm.desc}</div>
                      </td>
                      {['Admin', 'AML Analyst', 'Investigator', 'Viewer'].map((role) => {
                        const isChecked = permissions[role]?.[perm.key] ?? false;
                        return (
                          <td key={role} className="py-3 px-4 text-center">
                            <button
                              onClick={() => handleTogglePermission(role, perm.key)}
                              className={`w-6 h-6 rounded-lg inline-flex items-center justify-center transition-all ${
                                isChecked
                                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                  : 'bg-slate-800 text-slate-600 hover:bg-slate-700'
                              }`}
                            >
                              {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DETECTION RULES & EFFECTIVENESS */}
      {activeTab === 'rules' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Detection Rules & Effectiveness Performance</h3>
              <p className="text-xs text-slate-400">Track True Positive vs False Positive rates for each active heuristic.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ruleStats.map((r) => (
              <div key={r.rule_id} className="p-5 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-blue-400 bg-blue-950/80 px-2 py-0.5 rounded border border-blue-800/60">
                      {r.rule_code}
                    </span>
                    <h4 className="text-xs font-bold text-white mt-1.5 line-clamp-1">{r.rule_name}</h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      r.effectiveness_rating === 'HIGH'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-amber-950 text-amber-400 border border-amber-800'
                    }`}
                  >
                    {r.effectiveness_rating}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs py-1 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                  <div>
                    <p className="text-[10px] text-slate-400">True Positive</p>
                    <p className="font-mono font-bold text-emerald-400 text-sm">{r.true_positive_rate}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">False Positive</p>
                    <p className="font-mono font-bold text-rose-400 text-sm">{r.false_positive_rate}%</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>Triggered: <strong className="text-white">{r.alerts_generated}</strong> times</span>
                  <button
                    onClick={() => {
                      const matchedRule = rules.find((item) => item.id === r.rule_id);
                      if (matchedRule) handleToggleRule(matchedRule);
                    }}
                    className={`px-2 py-0.5 rounded font-bold text-[10px] border ${
                      r.is_active
                        ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {r.is_active ? 'Active' : 'Disabled'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SYSTEM MONITORING */}
      {activeTab === 'monitoring' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Queue throughput & backlog */}
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-4 h-4 text-blue-400" />
                <span>Detection Queue & Stream Processing</span>
              </h3>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300 font-medium">Pending Alerts Backlog</span>
                  <span className="font-mono font-bold text-rose-400">{health?.processing_queue.pending_alerts_backlog}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300 font-medium">Alerts In Triage Investigation</span>
                  <span className="font-mono font-bold text-amber-400">{health?.processing_queue.alerts_in_triage}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300 font-medium">Active Forensic Investigations</span>
                  <span className="font-mono font-bold text-indigo-400">{health?.processing_queue.active_investigations}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300 font-medium">Ingestion Pipeline Speed</span>
                  <span className="font-mono font-bold text-emerald-400">450 events / sec</span>
                </div>
              </div>
            </div>

            {/* Storage & Memory Subsystem */}
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                <span>Database & Cache Subsystem</span>
              </h3>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300 font-medium">Engine Mode</span>
                  <span className="font-mono font-bold text-white">SQLite WAL (64MB Cache)</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300 font-medium">Query Latency</span>
                  <span className="font-mono font-bold text-emerald-400">{health?.database_latency_ms} ms</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300 font-medium">Database File Size</span>
                  <span className="font-mono font-bold text-white">{health?.database_size_mb} MB</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300 font-medium">Failed Worker Jobs</span>
                  <span className="font-mono font-bold text-emerald-400">0 failures</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: AUDIT TRAIL LOGS */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search audit action, resource, details..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-mono">{filteredAuditLogs.length} audit entries</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden shadow-xl">
            <div className="overflow-x-auto max-h-[500px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] sticky top-0">
                  <tr>
                    <th className="py-3 px-3">Timestamp</th>
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-3">Resource</th>
                    <th className="py-3 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredAuditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-2.5 px-3 font-mono text-slate-400 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-slate-800 text-blue-300 border border-slate-700">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">
                        {log.resource_type} {log.resource_id ? `#${log.resource_id}` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 font-mono text-[11px]">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: CONFIGURATION CENTER */}
      {activeTab === 'config' && (
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-5 max-w-3xl">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Centralized System Parameters</h3>
            <p className="text-xs text-slate-400">Configure global transaction reporting thresholds and SLA windows.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Large Cash/Wire Threshold (USD)</label>
              <input
                type="number"
                value={config.large_tx_threshold_usd || 10000}
                onChange={(e) => setConfig({ ...config, large_tx_threshold_usd: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Critical Transaction Threshold (USD)</label>
              <input
                type="number"
                value={config.critical_tx_threshold_usd || 50000}
                onChange={(e) => setConfig({ ...config, critical_tx_threshold_usd: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Structuring Detection Lower Bound ($)</label>
              <input
                type="number"
                value={config.structuring_lower_usd || 8000}
                onChange={(e) => setConfig({ ...config, structuring_lower_usd: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Alert Escalation SLA (Hours)</label>
              <input
                type="number"
                value={config.alert_escalation_sla_hours || 24}
                onChange={(e) => setConfig({ ...config, alert_escalation_sla_hours: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={handleSaveConfig}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition-all"
            >
              Save Configuration Settings
            </button>
          </div>
        </div>
      )}

      {/* USER MODAL */}
      <Modal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingUser ? `Edit User: @${editingUser.username}` : 'Create Compliance User'}
      >
        <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={userFormData.full_name}
              onChange={(e) => setUserFormData({ ...userFormData, full_name: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Username</label>
              <input
                type="text"
                required
                disabled={!!editingUser}
                value={userFormData.username}
                onChange={(e) => setUserFormData({ ...userFormData, username: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Email</label>
              <input
                type="email"
                required
                value={userFormData.email}
                onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Role</label>
              <select
                value={userFormData.role}
                onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Admin">Admin</option>
                <option value="AML Analyst">AML Analyst</option>
                <option value="Investigator">Investigator</option>
                <option value="Viewer">Viewer</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Department</label>
              <input
                type="text"
                value={userFormData.department}
                onChange={(e) => setUserFormData({ ...userFormData, department: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">
              {editingUser ? 'New Password (leave blank to keep current)' : 'Password'}
            </label>
            <input
              type="password"
              placeholder={editingUser ? '••••••••' : 'Password123!'}
              value={userFormData.password}
              onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-mono focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md"
            >
              {editingUser ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
