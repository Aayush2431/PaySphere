import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, Send, CheckCircle2, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { formatINR } from '../utils/formatters';
import { downloadTransactionReceipt } from '../utils/receiptPdf';

export default function SendMoneyPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [recipient, setRecipient] = useState(location.state?.recipient || null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completedTxn, setCompletedTxn] = useState(null);

  const handleSearch = async (val) => {
    setQuery(val);
    if (val.trim().length < 2) return setResults([]);
    try {
      const { data } = await api.get(`/users/search?q=${encodeURIComponent(val)}`);
      setResults(data.data.users);
    } catch {
      setResults([]);
    }
  };

  const handleConfirmTransfer = async () => {
    setSubmitting(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      const { data } = await api.post(
        '/transfers',
        {
          receiverId: recipient._id,
          amount: Number(amount),
          description,
          type: location.state?.fromQr ? 'QR_PAYMENT' : 'P2P_TRANSFER',
        },
        { headers: { 'Idempotency-Key': idempotencyKey } }
      );
      setCompletedTxn(data.data.transaction);
      setConfirmOpen(false);
      toast.success('Transfer successful!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transfer failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedTxn) {
    return (
      <div className="max-w-md mx-auto bg-white dark:bg-navy-900 rounded-2xl p-8 shadow-card text-center border border-slate-100 dark:border-navy-800">
        <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
        <h2 className="text-2xl font-bold mt-4">Payment Successful</h2>
        <p className="text-3xl font-extrabold text-brand-600 mt-2">{formatINR(completedTxn.amount)}</p>
        <p className="text-sm text-slate-500 mt-1">
          Sent to {completedTxn.receiverId.fullName} (@{completedTxn.receiverId.username})
        </p>
        <p className="text-xs font-mono text-slate-400 mt-2">{completedTxn.transactionId}</p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => downloadTransactionReceipt(completedTxn)}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 font-semibold text-sm"
          >
            <Download className="w-4 h-4" /> Receipt PDF
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex-1 py-2.5 rounded-xl bg-brand-600 text-white font-semibold text-sm"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto bg-white dark:bg-navy-900 rounded-2xl p-6 sm:p-8 shadow-card border border-slate-100 dark:border-navy-800">
      <h1 className="text-xl font-bold mb-6">Send Money</h1>

      {!recipient ? (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by name, @username, email, or phone (e.g. priya)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div className="space-y-2">
            {results.map((u) => (
              <button
                key={u._id}
                onClick={() => setRecipient(u)}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-navy-800 hover:border-brand-500 border border-transparent text-left transition"
              >
                <div>
                  <p className="font-semibold text-sm">{u.fullName}</p>
                  <p className="text-xs text-slate-500">@{u.username} • {u.email}</p>
                </div>
                <span className="text-xs font-semibold text-brand-600">Select</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-brand-600/10 flex items-center justify-between">
            <div>
              <p className="text-xs text-brand-600 font-semibold">Sending To</p>
              <p className="font-bold">{recipient.fullName} (@{recipient.username})</p>
            </div>
            <button onClick={() => setRecipient(null)} className="text-xs underline text-slate-500">
              Change
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Amount (INR)</label>
            <input
              type="number"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="500.00"
              className="w-full px-4 py-3 text-xl font-bold rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Note (Optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Dinner split, rent, etc."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent outline-none"
            />
          </div>

          <button
            disabled={!amount || Number(amount) < 1}
            onClick={() => setConfirmOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> Continue to Confirm
          </button>
        </div>
      )}

      {confirmOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold">Confirm Transfer</h3>
            <p className="text-sm text-slate-500 mt-1">
              You are sending <strong>₹{Number(amount).toFixed(2)}</strong> to <strong>{recipient.fullName}</strong>.
            </p>
            <div className="mt-6 flex gap-3">
              <button onClick={() => setConfirmOpen(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-semibold">
                Cancel
              </button>
              <button
                disabled={submitting}
                onClick={handleConfirmTransfer}
                className="flex-1 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50"
              >
                {submitting ? 'Processing...' : 'Pay Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}