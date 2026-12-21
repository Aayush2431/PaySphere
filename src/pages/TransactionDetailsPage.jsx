import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import api from '../services/api';
import { formatINR, formatDate } from '../utils/formatters';
import { downloadTransactionReceipt } from '../utils/receiptPdf';

export default function TransactionDetailsPage() {
  const { id } = useParams();
  const [txn, setTxn] = useState(null);

  useEffect(() => {
    api.get(`/transfers/${id}`).then((res) => setTxn(res.data.data.transaction));
  }, [id]);

  if (!txn) return <div className="p-8 text-center text-slate-500">Loading receipt...</div>;

  return (
    <div className="max-w-lg mx-auto bg-white dark:bg-navy-900 rounded-2xl p-6 sm:p-8 shadow-card border border-slate-100 dark:border-navy-800 space-y-5">
      <Link to="/transactions" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600">
        <ArrowLeft className="w-4 h-4" /> Back to History
      </Link>
      <div className="text-center border-b border-slate-100 dark:border-navy-800 pb-5">
        <p className="text-xs text-slate-500">{txn.type.replace('_', ' ')}</p>
        <p className="text-3xl font-extrabold mt-1">{formatINR(txn.amount)}</p>
        <span className="inline-block mt-2 px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600">
          {txn.status}
        </span>
      </div>
      <div className="space-y-2.5 text-sm">
        {[
          ['Transaction ID', txn.transactionId],
          ['Reference', txn.referenceNumber],
          ['Sender', txn.senderId ? `${txn.senderId.fullName} (@${txn.senderId.username})` : 'Wallet Top-Up'],
          ['Receiver', txn.receiverId ? `${txn.receiverId.fullName} (@${txn.receiverId.username})` : '-'],
          ['Method', txn.paymentMethod],
          ['Note', txn.description || '—'],
          ['Date', formatDate(txn.createdAt)],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <span className="text-slate-500">{k}</span>
            <span className="font-medium text-right">{v}</span>
          </div>
        ))}
      </div>
      <button
        onClick={() => downloadTransactionReceipt(txn)}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm"
      >
        <Download className="w-4 h-4" /> Download PDF Receipt
      </button>
    </div>
  );
}