import { Link } from 'react-router-dom';
import { ShieldCheck, Zap, QrCode, Lock, ArrowRight } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-navy-950 text-white flex flex-col">
      <header className="max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">PaySphere</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-white transition">
            Sign In
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-sm font-semibold transition"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-600/20 text-brand-400 text-xs font-semibold mb-6">
            Smart Digital Payment Platform
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight">
            Instant payments, <span className="text-brand-400">bank-grade</span> ledger security.
          </h1>
          <p className="mt-6 text-slate-400 text-lg max-w-xl">
            Send money to peers in milliseconds, scan QR codes, track double-entry wallet statements, and top up securely with Razorpay test checkout.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 font-semibold transition shadow-lg shadow-brand-600/25"
            >
              Create Free Account <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-navy-700 font-semibold transition"
            >
              Demo Login
            </Link>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {[
            { icon: Zap, title: 'Atomic P2P Transfers', desc: 'ACID MongoDB transactions with idempotency protection.' },
            { icon: QrCode, title: 'Instant QR Payments', desc: 'Generate and scan opaque user QR codes seamlessly.' },
            { icon: Lock, title: 'Double-Entry Ledger', desc: 'Integer paise accounting that never loses precision.' },
            { icon: ShieldCheck, title: 'Argon2id + JWT Rotation', desc: 'HTTP-only refresh cookies with reuse detection.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="p-6 rounded-2xl bg-navy-900/80 border border-navy-800 hover:border-brand-600/50 transition">
              <div className="w-10 h-10 rounded-xl bg-brand-600/15 text-brand-400 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-white">{title}</h3>
              <p className="text-sm text-slate-400 mt-1.5">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}