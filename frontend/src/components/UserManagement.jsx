import React, { useState, useEffect, useRef } from 'react';
import { fetchUsers, createUser, updateUserRole, toggleUserStatus, resetUserPasswordAdmin, deleteUser } from '../api';
import { Shield, User, Key, CheckCircle, XCircle, Plus, Spinner, Search, Trash2 } from './Icon';
import { motion, AnimatePresence } from 'framer-motion';

export default function UserManagement({ toast }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setNewUser] = useState({ full_name: '', email: '', password: '', role: 'INSURANCE_ANALYST' });
  const [actionLoading, setActionLoading] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [errorState, setErrorState] = useState(null); // '403' or 'error'
  const hasShownErrorRef = useRef(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      setErrorState(null);
      const data = await fetchUsers();
      setUsers(Array.isArray(data) ? data : []);
      hasShownErrorRef.current = false;
    } catch (err) {
      if (err.response?.status === 403) {
        setErrorState('403');
      } else {
        setErrorState('error');
        if (!hasShownErrorRef.current) {
          toast.error('Failed to load users');
          hasShownErrorRef.current = true;
        }
      }
    }
    setLoading(false);
  };

  const handleCreateUser = async () => {
    try {
      await createUser(newUser);
      toast.success('User created successfully');
      setShowAddModal(false);
      loadUsers();
      setNewUser({ full_name: '', email: '', password: '', role: 'INSURANCE_ANALYST' }); // reset
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create user');
    }
  };

  const handleToggleStatus = async (user) => {
    setActionLoading(`status-${user.id}`);
    try {
      await toggleUserStatus(user.id, !user.is_active);
      toast.success(`User ${user.is_active ? 'deactivated' : 'activated'}`);
      loadUsers();
    } catch (err) {
      toast.error('Failed to change status');
    }
    setActionLoading(null);
  };

  const handleChangeRole = async (userId, role) => {
    setActionLoading(`role-${userId}`);
    try {
      await updateUserRole(userId, role);
      toast.success('Role updated successfully');
      loadUsers();
    } catch (err) {
      toast.error('Failed to update role');
    }
    setActionLoading(null);
  };

  const handleResetPassword = async (userId) => {
    const newPass = prompt("Enter new password for this user:");
    if (!newPass) return;
    setActionLoading(`pass-${userId}`);
    try {
      await resetUserPasswordAdmin(userId, newPass);
      toast.success('Password reset successfully');
    } catch (err) {
      toast.error('Failed to reset password');
    }
    setActionLoading(null);
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) return;
    setActionLoading(`delete-${userId}`);
    try {
      await deleteUser(userId);
      toast.success('User deleted successfully');
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete user');
    }
    setActionLoading(null);
  };

  const filteredUsers = users.filter(u => 
    u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-[var(--bg-surface)]">
      
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-6 bg-[var(--bg-card)] border-b border-[var(--border)] shrink-0 gap-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">User Directory</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">Manage operator access, roles, and authentication state.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input 
              type="text" 
              placeholder="Search users..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-9 h-10 w-full"
            />
          </div>
          <button onClick={() => setShowAddModal(true)} className="btn btn-primary h-10 px-5 shrink-0 shadow-sm">
            <Plus size={16} /> <span className="hidden sm:inline">Add Operator</span>
          </button>
        </div>
      </div>

      {/* Main Table Content */}
      <div className="flex-1 overflow-auto custom-scrollbar bg-[var(--bg-surface)] p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-[var(--text-muted)] animate-pulse">
            <Spinner size={32} />
            <span className="mt-4 font-semibold text-sm">Loading user directory...</span>
          </div>
        ) : errorState === '403' ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
              <Shield size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900">Access Denied</h3>
            <p className="text-sm text-gray-500 mt-2 max-w-md">You do not have the required permissions (SUPER_ADMIN) to view or manage users.</p>
          </div>
        ) : errorState === 'error' ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 bg-orange-100 text-orange-500 rounded-full flex items-center justify-center mb-4">
              <XCircle size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900">Data Fetch Failed</h3>
            <p className="text-sm text-gray-500 mt-2 max-w-md mb-6">There was a problem loading the user directory.</p>
            <button onClick={loadUsers} className="btn btn-primary px-6 font-bold shadow-sm">Retry</button>
          </div>
        ) : (
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead className="bg-[var(--bg-subtle)] border-b border-[var(--border)]">
                  <tr>
                    <th className="py-4 px-6 text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Operator Details</th>
                    <th className="py-4 px-6 text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Assigned Role</th>
                    <th className="py-4 px-6 text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Status</th>
                    <th className="py-4 px-6 text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Last Activity</th>
                    <th className="py-4 px-6 text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)] text-right">Security Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-12 text-center text-[var(--text-muted)] text-sm">
                        No operators found matching your search.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map(u => (
                      <tr key={u.id} className="hover:bg-[var(--bg-subtle)] transition-colors group">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[var(--bg-card2)] border border-[var(--border)] flex items-center justify-center text-[var(--primary)] font-bold text-sm">
                              {u.full_name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="text-sm font-bold text-[var(--text-primary)]">{u.full_name}</div>
                              <div className="text-xs text-[var(--text-muted)] mt-0.5">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="relative">
                            <select
                              value={u.role}
                              onChange={(e) => handleChangeRole(u.id, e.target.value)}
                              disabled={actionLoading === `role-${u.id}`}
                              className="input h-8 py-0 pl-2 pr-8 text-xs font-semibold bg-[var(--bg-card)] cursor-pointer disabled:opacity-50"
                            >
                              <option value="SUPER_ADMIN">Super Admin</option>
                              <option value="INSURANCE_ANALYST">Insurance Analyst</option>
                              <option value="DISTRICT_OFFICER">District Officer</option>
                              <option value="AUDITOR">Auditor</option>
                            </select>
                            {actionLoading === `role-${u.id}` && (
                              <div className="absolute right-8 top-1/2 -translate-y-1/2">
                                <Spinner size={12} />
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          {u.is_active ? (
                            <span className="pill bg-[var(--success-soft)] text-[var(--success)] border-[var(--success)]/20 text-[10px] font-bold uppercase tracking-wider">
                              Active
                            </span>
                          ) : (
                            <span className="pill bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/20 text-[10px] font-bold uppercase tracking-wider">
                              Suspended
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-xs text-[var(--text-secondary)] font-mono">
                          {u.last_activity ? new Date(u.last_activity).toLocaleString() : <span className="italic text-[var(--text-faint)]">Never logged in</span>}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleResetPassword(u.id)}
                              disabled={actionLoading === `pass-${u.id}`}
                              className="btn btn-ghost w-8 h-8 p-0 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--primary-soft)]"
                              title="Reset Password"
                            >
                              <Key size={14} />
                            </button>
                            <button
                              onClick={() => handleToggleStatus(u)}
                              disabled={actionLoading === `status-${u.id}`}
                              className={`btn btn-ghost w-8 h-8 p-0 flex items-center justify-center transition-colors ${
                                u.is_active 
                                  ? 'text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]' 
                                  : 'text-[var(--text-muted)] hover:text-[var(--success)] hover:bg-[var(--success-soft)]'
                              }`}
                              title={u.is_active ? 'Suspend User' : 'Reactivate User'}
                            >
                              {u.is_active ? <XCircle size={14} /> : <CheckCircle size={14} />}
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              disabled={actionLoading === `delete-${u.id}`}
                              className="btn btn-ghost w-8 h-8 p-0 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                              title="Delete User"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Operator Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ y: 20, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: 0.95 }}
              className="bg-[var(--bg-card)] w-full max-w-md rounded-2xl border border-[var(--border)] shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-[var(--border)] bg-[var(--bg-subtle)]">
                <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <User size={18} className="text-[var(--primary)]" /> Provision New Operator
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Full Name</label>
                  <input type="text" placeholder="Jane Doe" className="input" value={newUser.full_name} onChange={e => setNewUser({...newUser, full_name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Email Address</label>
                  <input type="email" placeholder="jane.doe@organization.com" className="input" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Temporary Password</label>
                  <input type="password" placeholder="••••••••" className="input font-mono" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">Initial Role Assignment</label>
                  <select className="input font-semibold" value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})}>
                    <option value="INSURANCE_ANALYST">Insurance Analyst</option>
                    <option value="DISTRICT_OFFICER">District Officer</option>
                    <option value="AUDITOR">Auditor</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </select>
                </div>
              </div>
              <div className="p-6 border-t border-[var(--border)] bg-[var(--bg-subtle)] flex gap-3">
                <button onClick={() => setShowAddModal(false)} className="btn btn-outline border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-card)] flex-1 font-bold">Cancel</button>
                <button onClick={handleCreateUser} className="btn btn-primary flex-1 font-bold">Provision Operator</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
