import { useEffect, useState } from 'react';
import { Users, Wallet, Receipt, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import api from '../services/api';
import { formatINR, formatDate } from '../utils/formatters';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/admin/dashboard').then((res) => setData(res.data.data));
  }, []);

  if (!data) return <div className="p-8 text-center text-slate-500">Loading admin metrics...</div>;

  const cards = [
    { label: 'Registered Users', value: data.metrics.totalUsers, icon: Users },
    { label: 'Active Demo Wallets', value: data.metrics.totalWallets, icon: Wallet },
    { label: 'Total Transactions', value: data.metrics.totalTransactions, icon: Receipt },
    { label: 'Total Volume', value: formatINR(data.metrics.totalVolumePaise), icon: TrendingUp },
  ];

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-white dark:bg-navy-900 rounded-2xl p-5 shadow-card border border-slate-100 dark:border-navy-800">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>{label}</span>
              <Icon className="w-4 h-4 text-brand-600" />
            </div>
            <p className="text-2xl font-extrabold mt-2">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800">
          <h2 className="font-bold mb-4">Monthly Volume (INR)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyChart}>
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="volumeRupees" fill="#7c3aed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-navy-800">
          <h2 className="font-bold mb-4">Recent Platform Transactions</h2>
          <div className="space-y-3">
            {data.recentTransactions.map((t) => (
              <div key={t._id} className="flex items-center justify-between text-sm p-3 rounded-xl bg-slate-50 dark:bg-navy-800">
                <div>
                  <p className="font-semibold">{t.transactionId}</p>
                  <p className="text-xs text-slate-500">{formatDate(t.createdAt)} • {t.type}</p>
                </div>
                <span className="font-bold text-brand-600">{formatINR(t.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}