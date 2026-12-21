import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devToken, setDevToken] = useState('');

  const handleRequest = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      if (data.data?.resetToken) {
        setDevToken(data.data.resetToken);
        setToken(data.data.resetToken);
      }
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Request failed');
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      toast.success('Password updated! Please log in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-2xl shadow-card p-8 border border-slate-100 dark:border-navy-800">
        <h1 className="text-xl font-bold mb-2">Reset Your Password</h1>
        {step === 1 ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <p className="text-sm text-slate-500">Enter your registered email to receive a reset token.</p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@paysphere.dev"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent outline-none"
            />
            <button className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold">Generate Reset Token</button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            {devToken && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 text-xs break-all">
                <strong>Dev Mode Simulation Token:</strong> {devToken}
              </div>
            )}
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste reset token"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent outline-none"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (8+ chars, 1 uppercase, 1 number)"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent outline-none"
            />
            <button className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold">Update Password</button>
          </form>
        )}
        <p className="mt-5 text-center text-sm">
          <Link to="/login" className="text-brand-600 hover:underline">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}