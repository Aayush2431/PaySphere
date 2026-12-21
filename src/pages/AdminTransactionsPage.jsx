import { useEffect, useState } from 'react';
import api from '../services/api';
import { formatINR, formatDate } from '../utils/formatters';

export default function AdminTransactionsPage() {
  const [tab, setTab] = useState('txns');
  const [txns, setTxns] = useState([]);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/admin/transactions').then((res) => setTxns(res.data.data.transactions));
    api.get('/admin/audit-logs').then((res) => setLogs(res.data.data.logs));
  }, []);

  return (
    <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800 space-y-4">
      <div className="flex gap-2">
        <button
          onClick={() => setTab('txns')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'txns' ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-navy-800'}`}
        >
          Transactions ({txns.length})
        </button>
        <button
          onClick={() => setTab('logs')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'logs' ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-navy-800'}`}
        >
          Audit Logs ({logs.length})
        </button>
      </div>

      {tab === 'txns' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase border-b border-slate-200 dark:border-navy-800">
              <tr>
                <th className="py-3 pr-4">Txn ID</th>
                <th className="py-3 pr-4">Sender - Receiver</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 pr-4">Method</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
              {txns.map((t) => (
                <tr key={t._id}>
                  <td className="py-3 pr-4 font-mono text-xs">{t.transactionId}</td>
                  <td className="py-3 pr-4">{t.senderId?.username || 'TOPUP'} - {t.receiverId?.username}</td>
                  <td className="py-3 pr-4 font-bold">{formatINR(t.amount)}</td>
                  <td className="py-3 pr-4 text-xs">{t.paymentMethod}</td>
                  <td className="py-3 text-xs font-semibold text-emerald-600">{t.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-2">
          {logs.map((l) => (
            <div key={l._id} className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 text-xs flex justify-between gap-4">
              <div>
                <span className="font-bold text-brand-600">{l.action}</span>
                <span className="text-slate-500 ml-2">by {l.actorId?.email || 'System'}</span>
              </div>
              <span className="text-slate-400">{formatDate(l.createdAt)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}