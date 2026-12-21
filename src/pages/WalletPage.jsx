import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, PlusCircle, Send, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatINR, formatDate } from '../utils/formatters';
import { downloadWalletStatement } from '../utils/receiptPdf';

export default function WalletPage() {
  const { user } = useAuth();
  const [data, setData] = useState({ wallet: null, stats: null, entries: [], loading: true });

  useEffect(() => {
    Promise.all([api.get('/wallet'), api.get('/wallet/statement?limit=20')])
      .then(([wRes, sRes]) => {
        setData({
          wallet: wRes.data.data.wallet,
          stats: wRes.data.data.stats,
          entries: sRes.data.data.entries,
          loading: false,
        });
      })
      .catch(() => {
        toast.error('Failed to load wallet');
        setData((prev) => ({ ...prev, loading: false }));
      });
  }, []);

  if (data.loading) return <div className="p-8 text-center text-slate-500">Loading wallet...</div>;

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-4">
        <div className="md:col-span-1 rounded-2xl bg-gradient-to-br from-navy-900 to-brand-700 text-white p-6 shadow-lg">
          <p className="text-xs text-slate-300">Available Balance</p>
          <p className="text-3xl font-extrabold mt-1">{formatINR(data.wallet?.balance)}</p>
          <div className="mt-5 flex gap-2">
            <Link to="/add-money" className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold">
              <PlusCircle className="w-4 h-4" /> Add Money
            </Link>
            <Link to="/send" className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-brand-500 hover:bg-brand-400 text-xs font-semibold">
              <Send className="w-4 h-4" /> Send
            </Link>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800">
          <div className="flex items-center gap-2 text-emerald-600 text-sm font-semibold">
            <ArrowDownLeft className="w-4 h-4" /> Total Credited
          </div>
          <p className="text-2xl font-bold mt-2">{formatINR(data.stats?.totalCredited)}</p>
        </div>

        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800">
          <div className="flex items-center gap-2 text-rose-500 text-sm font-semibold">
            <ArrowUpRight className="w-4 h-4" /> Total Debited
          </div>
          <p className="text-2xl font-bold mt-2">{formatINR(data.stats?.totalDebited)}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg">Double-Entry Ledger Statement</h2>
          <button
            onClick={() => downloadWalletStatement(user, data.entries)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 dark:bg-brand-600 text-white text-xs font-semibold hover:opacity-90"
          >
            <Download className="w-4 h-4" /> Download PDF
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase border-b border-slate-200 dark:border-navy-800">
              <tr>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Entry</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 pr-4">Balance After</th>
                <th className="py-3">Transaction ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
              {data.entries.map((e) => (
                <tr key={e._id}>
                  <td className="py-3 pr-4 text-slate-500">{formatDate(e.createdAt)}</td>
                  <td className="py-3 pr-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${e.entryType === 'CREDIT' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-500'}`}>
                      {e.entryType}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-semibold">{formatINR(e.amount)}</td>
                  <td className="py-3 pr-4">{formatINR(e.balanceAfter)}</td>
                  <td className="py-3 font-mono text-xs">{e.transactionId?.transactionId || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}