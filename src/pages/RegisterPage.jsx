import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', username: '', email: '', phone: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register(form);
      toast.success('Account & demo wallet created!');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.errors?.[0] || err.response?.data?.message || 'Registration failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-2xl shadow-card p-8 border border-slate-100 dark:border-navy-800">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-900 dark:text-white">Create PaySphere Account</h1>
            <p className="text-xs text-slate-500">Instant INR demo wallet provisioned automatically</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {[
            { key: 'fullName', label: 'Full Name', type: 'text', placeholder: 'Aarav Sharma' },
            { key: 'username', label: 'Username', type: 'text', placeholder: 'aarav_sharma' },
            { key: 'email', label: 'Email', type: 'email', placeholder: 'aarav@example.com' },
            { key: 'phone', label: 'Mobile Number (10 digits)', type: 'tel', placeholder: '9876543210' },
            { key: 'password', label: 'Password (8+ chars, 1 uppercase, 1 number)', type: 'password', placeholder: '••••••••' },
          ].map(({ key, label, type, placeholder }) => (
            <div key={key}>
              <label className="block text-sm font-medium mb-1">{label}</label>
              <input
                type={type}
                required
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                placeholder={placeholder}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          ))}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 mt-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold transition disabled:opacity-60"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-600 font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}