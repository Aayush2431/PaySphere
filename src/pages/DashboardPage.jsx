import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Send, Download, QrCode, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState({ balance: 0, loading: true });
  const [recentTxns, setRecentTxns] = useState([]);

  useEffect(() => {
    Promise.allSettled([api.get('/wallet'), api.get('/transfers?limit=5')]).then(([wRes, tRes]) => {
      if (wRes.status === 'fulfilled') {
        setWallet({ balance: wRes.value.data.data.wallet.balance, loading: false });
      } else {
        setWallet({ balance: 0, loading: false });
      }
      if (tRes.status === 'fulfilled') {
        setRecentTxns(tRes.value.data.data.transactions || []);
      }
    });
  }, []);

  const chartData = [
    { month: 'Aug', volume: 4200 },
    { month: 'Sep', volume: 6800 },
    { month: 'Oct', volume: 5100 },
    { month: 'Nov', volume: 8900 },
    { month: 'Dec', volume: wallet.balance / 100 || 10000 },
  ];

  const quickActions = [
    { to: '/add-money', label: 'Add Money', icon: PlusCircle, color: 'bg-emerald-500/10 text-emerald-600' },
    { to: '/send', label: 'Send Money', icon: Send, color: 'bg-brand-600/10 text-brand-600' },
    { to: '/receive', label: 'Receive', icon: Download, color: 'bg-sky-500/10 text-sky-600' },
    { to: '/scan', label: 'Scan QR', icon: QrCode, color: 'bg-amber-500/10 text-amber-600' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Wallet Card */}
      <div className="rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 text-white p-6 sm:p-8 shadow-xl">
        <p className="text-sm text-slate-300">Available Demo Wallet Balance</p>
        <div className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight">
          {wallet.loading ? 'Loading...' : formatINR(wallet.balance)}
        </div>
        <p className="mt-1 text-xs text-slate-300">PaySphere ID: @{user?.username} • QR: {user?.qrCodeId}</p>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur text-sm font-semibold transition"
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </div>
      </div>

      {/* Analytics + Recent Activity */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800">
          <h2 className="font-bold text-navy-900 dark:text-white mb-4">Monthly Activity (INR)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="volume" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-navy-900 dark:text-white">Recent Transactions</h2>
            <Link to="/transactions" className="text-xs font-semibold text-brand-600 hover:underline">
              View All
            </Link>
          </div>
          {recentTxns.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No recent transfers yet.</p>
          ) : (
            <div className="space-y-3">
              {recentTxns.map((txn) => {
                const isSender = txn.senderId?._id === user?._id;
                return (
                  <div key={txn._id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-navy-800">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isSender ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                        {isSender ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{txn.type.replace('_', ' ')}</p>
                        <p className="text-xs text-slate-500">{txn.status}</p>
                      </div>
                    </div>
                    <span className={`text-sm font-bold ${isSender ? 'text-rose-500' : 'text-emerald-500'}`}>
                      {isSender ? '-' : '+'}{formatINR(txn.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}