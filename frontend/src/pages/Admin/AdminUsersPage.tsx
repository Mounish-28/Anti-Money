import React, { useEffect, useState } from 'react';
import { adminService } from '../../api/services';
import { User, UserRole } from '../../types';
import { Modal } from '../../components/common/Modal';
import { formatDate } from '../../utils/formatters';
import {
  ShieldCheck,
  UserPlus,
  Edit2,
  Trash2,
  Lock,
  CheckCircle,
  XCircle,
  History,
} from 'lucide-react';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Edit user modal
  const [editModalOpen, setEditModalOpen] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('AML Analyst');
  const [editDepartment, setEditDepartment] = useState<string>('');
  const [editActive, setEditActive] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchUsersAndLogs = async () => {
    setLoading(true);
    try {
      const [uData, lData] = await Promise.all([
        adminService.getUsers(),
        adminService.getAuditLogs(15),
      ]);
      setUsers(uData);
      setAuditLogs(lData);
    } catch (err) {
      console.error('Error loading users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersAndLogs();
  }, []);

  const handleOpenEdit = (user: User) => {
    setSelectedUser(user);
    setEditRole(user.role);
    setEditDepartment(user.department || '');
    setEditActive(user.is_active);
    setEditModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      await adminService.updateUser(selectedUser.id, {
        role: editRole,
        department: editDepartment,
        is_active: editActive,
      });
      setEditModalOpen(false);
      fetchUsersAndLogs();
    } catch (err) {
      console.error('Error saving user:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <ShieldCheck className="w-7 h-7 text-purple-400" />
          <span>User & RBAC Access Control</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Manage system compliance users, role assignments, department permissions, and audit logs.
        </p>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            System Users ({users.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px]">
              <tr>
                <th className="py-3.5 px-4 font-semibold">User</th>
                <th className="py-3.5 px-4 font-semibold">Username</th>
                <th className="py-3.5 px-4 font-semibold">Role</th>
                <th className="py-3.5 px-4 font-semibold">Department</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold">Last Login</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-white">
                    <div>
                      <span>{u.full_name}</span>
                      <span className="block text-[11px] text-slate-400 font-normal">{u.email}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-blue-400">{u.username}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                        u.role === 'Admin'
                          ? 'bg-purple-950/80 text-purple-300 border-purple-800'
                          : u.role === 'Investigator'
                          ? 'bg-amber-950/80 text-amber-300 border-amber-800'
                          : 'bg-blue-950/80 text-blue-300 border-blue-800'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">{u.department || 'Compliance'}</td>
                  <td className="py-3.5 px-4">
                    {u.is_active ? (
                      <span className="text-emerald-400 flex items-center gap-1 font-semibold text-[11px]">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Active</span>
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Disabled</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-400 text-[11px]">
                    {u.last_login ? formatDate(u.last_login) : 'Never'}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleOpenEdit(u)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                      title="Edit User"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Logs Stream */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <History className="w-4 h-4 text-purple-400" />
          <span>Security & System Audit Log Stream</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Resource</th>
                <th className="py-2.5 px-3">Target ID</th>
                <th className="py-2.5 px-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 text-slate-400">{formatDate(log.created_at)}</td>
                  <td className="py-2.5 px-3 font-bold text-purple-400">{log.action}</td>
                  <td className="py-2.5 px-3 text-slate-300">{log.resource_type}</td>
                  <td className="py-2.5 px-3 text-blue-400">{log.resource_id || '-'}</td>
                  <td className="py-2.5 px-3 text-slate-300 font-sans text-xs">{log.details || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit User Modal */}
      <Modal isOpen={editModalOpen} onClose={() => setEditModalOpen(false)} title="Modify User Account & Role">
        <form onSubmit={handleSaveUser} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">User Full Name</label>
            <input
              type="text"
              disabled
              value={selectedUser?.full_name || ''}
              className="w-full bg-slate-950/50 border border-slate-800 text-slate-400 rounded-xl p-2.5 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Assign Role</label>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as UserRole)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-500"
            >
              <option value="Admin">Admin (Full Control)</option>
              <option value="AML Analyst">AML Analyst (Monitoring & Triage)</option>
              <option value="Investigator">Investigator (Cases & Evidence)</option>
              <option value="Viewer">Viewer (Read Only)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">Department</label>
            <input
              type="text"
              value={editDepartment}
              onChange={(e) => setEditDepartment(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="activeCheckbox"
              checked={editActive}
              onChange={(e) => setEditActive(e.target.checked)}
              className="w-4 h-4 rounded bg-slate-950 border-slate-800 text-purple-600 focus:ring-purple-500"
            />
            <label htmlFor="activeCheckbox" className="text-xs text-slate-300 font-medium">
              Account Active & Enabled
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold"
            >
              {submitting ? 'Saving...' : 'Save User Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
