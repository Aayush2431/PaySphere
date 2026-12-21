import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowDownLeft, Search } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatINR, formatDate } from '../utils/formatters';

export default function TransactionHistoryPage() {
  const { user } = useAuth();
  const [txns, setTxns] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: '', type: '', status: '', page: 1 });

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.type) params.set('type', filters.type);
    if (filters.status) params.set('status', filters.status);
    params.set('page', filters.page);

    api.get(`/transfers?${params.toString()}`).then((res) => {
      setTxns(res.data.data.transactions);
      setPagination(res.data.data.pagination);
    });
  }, [filters]);

  return (
    <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800 space-y-5">
      <h1 className="text-xl font-bold">Transaction History</h1>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search Txn ID or note..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent text-sm"
          />
        </div>
        <select
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent text-sm"
        >
          <option value="">All Types</option>
          <option value="P2P_TRANSFER">P2P Transfer</option>
          <option value="QR_PAYMENT">QR Payment</option>
          <option value="WALLET_TOPUP">Wallet Top-Up</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent text-sm"
        >
          <option value="">All Statuses</option>
          <option value="SUCCESS">Success</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-navy-800">
        {txns.map((txn) => {
          const isSender = txn.senderId?._id === user?._id;
          const peer = isSender ? txn.receiverId : txn.senderId;
          return (
            <Link
              key={txn._id}
              to={`/transactions/${txn._id}`}
              className="flex items-center justify-between py-4 hover:bg-slate-50 dark:hover:bg-navy-800/50 px-2 rounded-xl transition"
            >
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${isSender ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                  {isSender ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
                </div>
                <div>
                  <p className="font-semibold text-sm">{peer ? peer.fullName : 'Wallet Top-Up'}</p>
                  <p className="text-xs text-slate-500">{formatDate(txn.createdAt)} • {txn.transactionId}</p>
                </div>
              </div>
              <div className="text-right">
                <p className={`font-bold text-sm ${isSender ? 'text-rose-500' : 'text-emerald-500'}`}>
                  {isSender ? '-' : '+'}{formatINR(txn.amount)}
                </p>
                <p className="text-[11px] text-slate-400">{txn.status}</p>
              </div>
            </Link>
          );
        })}
        {txns.length === 0 && <p className="py-10 text-center text-sm text-slate-500">No matching transactions found.</p>}
      </div>

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 pt-2">
          <button
            disabled={pagination.page <= 1}
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
            className="px-3 py-1.5 rounded-lg border text-xs disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-xs self-center">Page {pagination.page} of {pagination.pages}</span>
          <button
            disabled={pagination.page >= pagination.pages}
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
            className="px-3 py-1.5 rounded-lg border text-xs disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}