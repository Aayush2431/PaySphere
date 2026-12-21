import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { formatINR } from '../utils/formatters';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');

  const load = (search = '') => {
    api.get(`/admin/users?q=${encodeURIComponent(search)}`).then((res) => setUsers(res.data.data.users));
  };

  useEffect(() => {
    load(q);
  }, [q]);

  const toggleStatus = async (u) => {
    const nextStatus = u.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
    try {
      await api.put(`/admin/users/${u._id}/status`, { status: nextStatus });
      toast.success(`${u.fullName} is now ${nextStatus}`);
      load(q);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">User Management</h1>
        <input
          type="text"
          placeholder="Search users..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent text-sm"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-500 uppercase border-b border-slate-200 dark:border-navy-800">
            <tr>
              <th className="py-3 pr-4">User</th>
              <th className="py-3 pr-4">Email</th>
              <th className="py-3 pr-4">Wallet Balance</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
            {users.map((u) => (
              <tr key={u._id}>
                <td className="py-3 pr-4 font-semibold">{u.fullName} <span className="text-xs text-slate-400">@{u.username}</span></td>
                <td className="py-3 pr-4">{u.email}</td>
                <td className="py-3 pr-4 font-mono">{formatINR(u.walletBalance)}</td>
                <td className="py-3 pr-4">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-500'}`}>
                    {u.status}
                  </span>
                </td>
                <td className="py-3">
                  <button
                    onClick={() => toggleStatus(u)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold ${u.status === 'ACTIVE' ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-600'}`}
                  >
                    {u.status === 'ACTIVE' ? 'Block' : 'Unblock'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}