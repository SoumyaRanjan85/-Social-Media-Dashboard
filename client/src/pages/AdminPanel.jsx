import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Users,
  ShieldAlert,
  Terminal,
  Clock,
  Search,
  Loader2,
  Lock,
  Unlock,
  AlertCircle,
  FileText
} from 'lucide-react';

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('USERS'); // USERS, LOGS, QUEUE
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Lists states
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [queue, setQueue] = useState([]);
  const [userSearch, setUserSearch] = useState('');

  // Pagination states
  const [userPage, setUserPage] = useState(1);
  const [logPage, setLogPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // 1. Fetch Users lists
  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get('/api/admin/users', {
        params: { search: userSearch, page: userPage, limit: 10 }
      });
      setUsers(response.data.users);
      setTotalPages(response.data.totalPages);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to pull system user list.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Fetch system logs list
  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get('/api/admin/logs', {
        params: { page: logPage, limit: 15 }
      });
      setLogs(response.data.logs);
      setTotalPages(response.data.totalPages);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to pull activity logs.');
    } finally {
      setLoading(false);
    }
  };

  // 3. Fetch global queue list
  const fetchQueue = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get('/api/admin/scheduled-posts');
      setQueue(response.data.scheduled);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch global publishing queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'USERS') fetchUsers();
    if (activeTab === 'LOGS') fetchLogs();
    if (activeTab === 'QUEUE') fetchQueue();
  }, [activeTab, userPage, logPage, userSearch]);

  // 4. Update user account status (Suspend / Activate)
  const handleUserStatusToggle = async (userId, currentStatus) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    if (confirm(`Are you sure you want to update this user status to ${nextStatus}?`)) {
      try {
        await axios.put(`/api/admin/users/${userId}/status`, { status: nextStatus });
        // Refresh grid
        fetchUsers();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to update user status.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">Admin Control Portal</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Perform user management, audit activity logs, and monitor scheduled queues</p>
        </div>

        {/* Tab switchers */}
        <div className="flex bg-slate-200 dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-xl p-1 shrink-0">
          {[
            { key: 'USERS', label: 'Manage Users', icon: Users },
            { key: 'QUEUE', label: 'Monitor Queue', icon: Clock },
            { key: 'LOGS', label: 'Audit Logs', icon: Terminal }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  setUserPage(1);
                  setLogPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  activeTab === tab.key
                    ? 'bg-white dark:bg-slate-800 text-indigo-500 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid displays container */}
      <div className="glass-card rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-450 gap-2">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            <span className="text-xs">Loading records...</span>
          </div>
        ) : (
          <>
            {/* A. MANAGE USERS GRID */}
            {activeTab === 'USERS' && (
              <div className="space-y-4 p-4">
                {/* Search Bar */}
                <div className="relative w-full max-w-sm">
                  <input
                    type="text"
                    placeholder="Search users by email or company..."
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setUserPage(1);
                    }}
                    className="w-full px-4 py-2 pl-9 border rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                </div>

                {/* Table grid */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 bg-slate-50/50 dark:bg-slate-950/20">
                        <th className="p-3">User Account</th>
                        <th className="p-3">Company</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Date Registered</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="p-8 text-center text-slate-450">No users found matching query.</td>
                        </tr>
                      ) : (
                        users.map((item) => (
                          <tr key={item.id} className="border-b border-slate-100 dark:border-slate-800 last:border-b-0 hover:bg-slate-50/30 dark:hover:bg-slate-900/10">
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <img
                                  src={item.profile?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80'}
                                  alt="avatar"
                                  className="w-8 h-8 rounded-lg object-cover"
                                />
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{item.email}</span>
                              </div>
                            </td>
                            <td className="p-3 text-slate-600 dark:text-slate-400">{item.profile?.company || 'N/A'}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.role === 'ADMIN' ? 'bg-indigo-500/10 text-indigo-500' : 'bg-slate-500/10 text-slate-500'}`}>{item.role}</span>
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>{item.status}</span>
                            </td>
                            <td className="p-3 text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => handleUserStatusToggle(item.id, item.status)}
                                className={`p-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                                  item.status === 'ACTIVE'
                                    ? 'bg-red-500/10 hover:bg-red-550 hover:text-white text-red-500 border border-red-500/20'
                                    : 'bg-emerald-500/10 hover:bg-emerald-600 hover:text-white text-emerald-500 border border-emerald-500/20'
                                }`}
                              >
                                {item.status === 'ACTIVE' ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                                <span>{item.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* B. MONITOR QUEUE GRID */}
            {activeTab === 'QUEUE' && (
              <div className="p-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 bg-slate-50/50 dark:bg-slate-950/20">
                        <th className="p-3">Owner</th>
                        <th className="p-3">Post Content</th>
                        <th className="p-3">Target Platform</th>
                        <th className="p-3">Scheduled Datetime</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queue.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="p-8 text-center text-slate-450">Scheduled queues are currently empty globally.</td>
                        </tr>
                      ) : (
                        queue.map((item) => (
                          <tr key={item.id} className="border-b border-slate-100 dark:border-slate-800 last:border-b-0">
                            <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{item.post.user?.email || 'N/A'}</td>
                            <td className="p-3 max-w-sm truncate text-slate-700 dark:text-slate-350">{item.post.content}</td>
                            <td className="p-3">
                              <span className="text-[10px] bg-indigo-500/15 text-indigo-500 font-bold px-2 py-0.5 rounded-lg">{item.post.platforms.join(', ')}</span>
                            </td>
                            <td className="p-3 text-slate-550 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {new Date(item.scheduledAt).toLocaleString()}</td>
                            <td className="p-3">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-amber-500/10 text-amber-500 font-semibold border border-amber-500/20">Queued</span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* C. AUDIT ACTIVITY LOGS */}
            {activeTab === 'LOGS' && (
              <div className="p-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse font-sans">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 bg-slate-50/50 dark:bg-slate-950/20">
                        <th className="p-3">Timestamp</th>
                        <th className="p-3">Email Actor</th>
                        <th className="p-3">Operation Action</th>
                        <th className="p-3">Details</th>
                        <th className="p-3">IP Address</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="p-8 text-center text-slate-450">Activity logs is empty.</td>
                        </tr>
                      ) : (
                        logs.map((item) => (
                          <tr key={item.id} className="border-b border-slate-100 dark:border-slate-800 last:border-b-0 hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                            <td className="p-3 text-slate-500">{new Date(item.createdAt).toLocaleString()}</td>
                            <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{item.user?.email || 'System Daemon'}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded font-mono text-[9px] uppercase tracking-wide text-indigo-500 font-bold">{item.action.replace(/_/g, ' ')}</span>
                            </td>
                            <td className="p-3 text-slate-600 dark:text-slate-400 max-w-xs truncate" title={item.details}>{item.details}</td>
                            <td className="p-3 text-slate-500 font-mono text-[10px]">{item.ipAddress || '127.0.0.1'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
