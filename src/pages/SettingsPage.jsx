import { Moon, Sun, ShieldCheck } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { dark, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="max-w-lg mx-auto bg-white dark:bg-navy-900 rounded-2xl p-6 sm:p-8 shadow-card border border-slate-100 dark:border-navy-800 space-y-6">
      <h1 className="text-xl font-bold">Settings</h1>

      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-navy-800">
        <div>
          <p className="font-semibold text-sm">Appearance</p>
          <p className="text-xs text-slate-500">Switch between Light and Dark fintech theme</p>
        </div>
        <button
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {dark ? 'Light Mode' : 'Dark Mode'}
        </button>
      </div>

      <div className="p-4 rounded-xl border border-slate-200 dark:border-navy-800 space-y-1.5">
        <div className="flex items-center gap-2 text-emerald-600 font-semibold text-sm">
          <ShieldCheck className="w-4 h-4" /> Active Security Controls
        </div>
        <p className="text-xs text-slate-500">
          Account ({user?.email}) is protected with Argon2id password hashing, short-lived JWT access tokens, and HTTP-only refresh-token rotation.
        </p>
      </div>
    </div>
  );
}