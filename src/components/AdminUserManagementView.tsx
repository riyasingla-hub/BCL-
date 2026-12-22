import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  UserPlus,
  KeyRound,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  X,
  Lock,
  Unlock,
  Users,
} from 'lucide-react';
import {
  AppUser,
  UserRole,
  ROLE_LABELS,
  ALL_NAV_MODULES,
  DEFAULT_MODULES_BY_ROLE,
} from '../types/auth';
import type { NavTab } from './Navbar';

interface AdminUserManagementViewProps {
  token: string;
  currentUser: AppUser;
  onNotify: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

export const AdminUserManagementView: React.FC<AdminUserManagementViewProps> = ({
  token,
  currentUser,
  onNotify,
}) => {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('PAYROLL_OFFICER');
  const [selectedModules, setSelectedModules] = useState<NavTab[]>(
    DEFAULT_MODULES_BY_ROLE.PAYROLL_OFFICER
  );
  const [assignedUnitsInput, setAssignedUnitsInput] = useState('ALL');
  const [creating, setCreating] = useState(false);

  // Edit Modal State
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('VIEWER');
  const [editModules, setEditModules] = useState<NavTab[]>([]);
  const [editUnitsInput, setEditUnitsInput] = useState('ALL');
  const [editNewPassword, setEditNewPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to load user accounts.');
        return;
      }
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch {
      setError('Network error while loading accounts.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setSelectedModules(DEFAULT_MODULES_BY_ROLE[nextRole]);
  };

  const toggleModule = (modId: NavTab, isEdit = false) => {
    if (isEdit) {
      setEditModules((prev) =>
        prev.includes(modId) ? prev.filter((m) => m !== modId) : [...prev, modId]
      );
    } else {
      setSelectedModules((prev) =>
        prev.includes(modId) ? prev.filter((m) => m !== modId) : [...prev, modId]
      );
    }
  };

  const parseUnits = (raw: string): string[] => {
    const cleaned = raw
      .split(',')
      .map((u) => u.trim().toUpperCase())
      .filter(Boolean);
    return cleaned.length > 0 ? cleaned : ['ALL'];
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Assigned password must be at least 8 characters long.');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          allowedModules: selectedModules,
          assignedUnits: parseUnits(assignedUnitsInput),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not create officer account.');
        return;
      }
      const createdUser = data.user as AppUser;
      setUsers((prev) => [...prev, createdUser]);
      setName('');
      setEmail('');
      setPassword('');
      setAssignedUnitsInput('ALL');
      onNotify(`Officer account created for ${createdUser.email} (${ROLE_LABELS[createdUser.role]}).`, 'success');
    } catch {
      setError('Network error while creating user account.');
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (u: AppUser) => {
    setEditingUser(u);
    setEditName(u.name);
    setEditRole(u.role);
    setEditModules(u.allowedModules);
    setEditUnitsInput(u.assignedUnits.join(', '));
    setEditNewPassword('');
    setError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (editNewPassword && editNewPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    setSavingEdit(true);
    try {
      const payload: Record<string, unknown> = {
        name: editName.trim(),
        role: editRole,
        allowedModules: editModules,
        assignedUnits: parseUnits(editUnitsInput),
      };
      if (editNewPassword.trim()) {
        payload.newPassword = editNewPassword;
      }
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to update officer account.');
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
      setEditingUser(null);
      onNotify(`Updated permissions for ${data.user.email}.`, 'success');
    } catch {
      setError('Network error while updating account.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleActive = async (target: AppUser) => {
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not update account status.');
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
      onNotify(
        `${data.user.email} is now ${data.user.isActive ? 'Active' : 'Suspended'}.`,
        'info'
      );
    } catch {
      setError('Network error while updating status.');
    }
  };

  const handleDeleteUser = async (target: AppUser) => {
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not delete account.');
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      onNotify(`Deleted officer account ${target.email}.`, 'warning');
    } catch {
      setError('Network error while deleting account.');
    }
  };

  const groupedModules = ALL_NAV_MODULES.reduce<Record<string, typeof ALL_NAV_MODULES>>(
    (acc, mod) => {
      if (!acc[mod.group]) acc[mod.group] = [];
      acc[mod.group].push(mod);
      return acc;
    },
    {}
  );

  if (currentUser.role !== 'MASTER_ADMIN') {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-rose-900 flex items-center gap-3 text-sm">
        <Lock className="w-5 h-5 text-rose-600 shrink-0" />
        <div>
          <p className="font-bold">Master / Admin Access Required</p>
          <p className="text-xs text-rose-800">
            Only the Master / Admin account can create officers, assign passwords, or modify module permissions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 uppercase tracking-wide">
            <Shield className="w-4 h-4" />
            <span>Master / Admin Control Center</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            Officer Accounts, Passwords &amp; Role Permissions
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create individual logins for Payroll Officers, Attendance Punching Officers, and Compliance Auditors. Only your Master Admin account can assign activities and units.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchUsers}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Accounts</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="text-rose-500 hover:text-rose-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Create Officer Account Form */}
      <form
        onSubmit={handleCreateUser}
        className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden"
      >
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <UserPlus className="w-4 h-4 text-indigo-400" />
            <span>Create New Officer / User Account</span>
          </div>
          <span className="text-[11px] text-slate-400">
            Passwords hashed with salted scrypt on server
          </span>
        </div>

        <div className="p-6 space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rajesh Kumar"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-900"
                required
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Login Email ID
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@bclpremises.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-900"
                required
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Assign Password (min 8 chars)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-900 font-mono"
                minLength={8}
                required
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Assigned Role
              </label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-900 font-medium"
              >
                <option value="PAYROLL_OFFICER">Payroll Officer</option>
                <option value="ATTENDANCE_OFFICER">Attendance Punching Officer</option>
                <option value="COMPLIANCE_OFFICER">Compliance Officer</option>
                <option value="VIEWER">Read-Only Viewer</option>
                <option value="MASTER_ADMIN">Master / Admin (Developer)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div className="lg:col-span-2 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">
                  Allowed Activities / Modules
                </label>
                <span className="text-[11px] text-slate-500">
                  {role === 'MASTER_ADMIN'
                    ? 'Master Admin always receives all modules'
                    : `${selectedModules.length} selected`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 bg-slate-50 p-3 rounded-lg border border-slate-200">
                {Object.entries(groupedModules).map(([groupName, mods]) => (
                  <div key={groupName} className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {groupName}
                    </div>
                    {mods.map((mod) => {
                      const disabled =
                        role === 'MASTER_ADMIN' || mod.id === 'admin-users';
                      const checked =
                        role === 'MASTER_ADMIN'
                          ? true
                          : selectedModules.includes(mod.id);
                      return (
                        <label
                          key={mod.id}
                          className={`flex items-center gap-2 text-[11px] ${
                            disabled ? 'text-slate-400' : 'text-slate-800 cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() => toggleModule(mod.id)}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="truncate">{mod.label}</span>
                        </label>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Assigned Unit Codes
                </label>
                <input
                  type="text"
                  value={assignedUnitsInput}
                  onChange={(e) => setAssignedUnitsInput(e.target.value)}
                  placeholder="ALL or 200, 2307, 450"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-900 font-mono"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Enter <span className="font-mono font-semibold">ALL</span> for every unit, or comma-separated unit codes (e.g. <span className="font-mono">200, 2307</span>).
                </p>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 shadow-sm cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4" />
                <span>{creating ? 'Creating Account...' : 'Create User & Assign Password'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Existing Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Users className="w-4 h-4 text-indigo-600" />
            <span>Registered Accounts ({users.length})</span>
          </div>
          <span className="text-[11px] text-slate-500">
            Signed in as <strong className="text-slate-800">{currentUser.email}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-4">Officer</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Modules</th>
                <th className="py-3 px-4">Assigned Units</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {loading ? 'Loading accounts...' : 'No officer accounts created yet.'}
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          u.role === 'MASTER_ADMIN'
                            ? 'text-indigo-700'
                            : u.role === 'PAYROLL_OFFICER'
                            ? 'text-amber-700'
                            : u.role === 'ATTENDANCE_OFFICER'
                            ? 'text-emerald-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {ROLE_LABELS[u.role]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {u.allowedModules.length} / {ALL_NAV_MODULES.length}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {u.assignedUnits.join(', ')}
                    </td>
                    <td className="py-3 px-4">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Suspended</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {u.lastLoginAt || 'Never'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          title="Edit permissions or reset password"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit / Reset Pwd</span>
                        </button>

                        {u.id !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                            title={u.isActive ? 'Suspend account' : 'Activate account'}
                          >
                            {u.isActive ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          </button>
                        )}

                        {u.id !== currentUser.id && u.role !== 'MASTER_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 rounded cursor-pointer"
                            title="Delete account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit User / Reset Password Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden"
          >
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">Edit Officer Permissions &amp; Password</h3>
                <p className="text-[11px] text-slate-400 font-mono">{editingUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Full Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => {
                      const next = e.target.value as UserRole;
                      setEditRole(next);
                      setEditModules(DEFAULT_MODULES_BY_ROLE[next]);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50"
                  >
                    <option value="PAYROLL_OFFICER">Payroll Officer</option>
                    <option value="ATTENDANCE_OFFICER">Attendance Punching Officer</option>
                    <option value="COMPLIANCE_OFFICER">Compliance Officer</option>
                    <option value="VIEWER">Read-Only Viewer</option>
                    <option value="MASTER_ADMIN">Master / Admin (Developer)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Assigned Units
                  </label>
                  <input
                    type="text"
                    value={editUnitsInput}
                    onChange={(e) => setEditUnitsInput(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Reset Password (optional)</span>
                  </label>
                  <input
                    type="password"
                    value={editNewPassword}
                    onChange={(e) => setEditNewPassword(e.target.value)}
                    placeholder="Leave blank to keep existing"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">
                  Assigned Modules
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  {ALL_NAV_MODULES.map((mod) => {
                    const disabled =
                      editRole === 'MASTER_ADMIN' || mod.id === 'admin-users';
                    const checked =
                      editRole === 'MASTER_ADMIN'
                        ? true
                        : editModules.includes(mod.id);
                    return (
                      <label
                        key={mod.id}
                        className={`flex items-center gap-2 text-[11px] ${
                          disabled ? 'text-slate-400' : 'text-slate-800 cursor-pointer'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => toggleModule(mod.id, true)}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        <span className="truncate">{mod.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 rounded-lg cursor-pointer whitespace-nowrap"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
