import { useEffect, useState } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { formatDate } from '../utils/formatters';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .get('/notifications')
      .then((res) => setItems(res.data.data.notifications))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch {
      toast.error('Failed to update notification');
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading notifications...</div>;

  return (
    <div className="max-w-2xl mx-auto bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800 space-y-4">
      <div className="flex items-center gap-2">
        <Bell className="w-5 h-5 text-brand-600" />
        <h1 className="text-xl font-bold">Notifications</h1>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-8">You're all caught up!</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n._id}
              className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                n.isRead
                  ? 'border-slate-100 dark:border-navy-800 opacity-75'
                  : 'border-brand-500/40 bg-brand-600/5'
              }`}
            >
              <div>
                <p className="font-semibold text-sm">{n.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                <p className="text-[11px] text-slate-400 mt-1.5">{formatDate(n.createdAt)}</p>
              </div>
              {!n.isRead && (
                <button
                  onClick={() => markRead(n._id)}
                  className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1 shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" /> Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}