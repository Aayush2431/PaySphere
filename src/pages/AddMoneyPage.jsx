import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, CheckCircle2, XCircle, ShieldAlert, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/formatters';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PRESETS = [500, 1000, 2000, 5000];

export default function AddMoneyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [amount, setAmount] = useState('1000');
  const [loading, setLoading] = useState(false);
  const [mockOrder, setMockOrder] = useState(null);
  const [result, setResult] = useState(null); // { status: 'success' | 'failed', message, amountPaise, orderId }

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    const numericAmt = Number(amount);
    if (!numericAmt || numericAmt < 10) {
      return toast.error('Minimum top-up amount is ₹10');
    }

    setLoading(true);
    try {
      const { data } = await api.post('/payments/create-order', { amount: numericAmt });
      const orderData = data.data;

      if (orderData.mode === 'MOCK_DEV') {
        setMockOrder(orderData);
        setLoading(false);
        return;
      }

      // Razorpay Test Mode Checkout
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        toast.error('Failed to load Razorpay Checkout SDK');
        setLoading(false);
        return;
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'PaySphere (Test Mode)',
        description: 'Academic Demo Wallet Top-Up',
        order_id: orderData.orderId,
        prefill: {
          name: user?.fullName,
          email: user?.email,
          contact: user?.phone,
        },
        theme: { color: '#7c3aed' },
        handler: async (response) => {
          try {
            await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setResult({
              status: 'success',
              amountPaise: orderData.amount,
              orderId: orderData.orderId,
              message: 'Razorpay Test Mode payment verified and demo wallet credited.',
            });
            toast.success('Demo wallet credited!');
          } catch (err) {
            setResult({
              status: 'failed',
              amountPaise: orderData.amount,
              orderId: orderData.orderId,
              message: err.response?.data?.message || 'Payment verification failed.',
            });
          }
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setResult({
          status: 'failed',
          amountPaise: orderData.amount,
          orderId: orderData.orderId,
          message: resp.error?.description || 'Payment failed in Razorpay Test Mode.',
        });
      });
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not initiate payment');
    } finally {
      setLoading(false);
    }
  };

  const handleMockComplete = async (succeed) => {
    if (!succeed) {
      setResult({
        status: 'failed',
        amountPaise: mockOrder.amount,
        orderId: mockOrder.orderId,
        message: 'Simulated payment cancelled in Local Dev Mock Mode.',
      });
      setMockOrder(null);
      return;
    }

    setLoading(true);
    try {
      await api.post('/payments/verify', {
        razorpay_order_id: mockOrder.orderId,
        razorpay_payment_id: `pay_mock_${Date.now()}`,
        razorpay_signature: '',
      });
      setResult({
        status: 'success',
        amountPaise: mockOrder.amount,
        orderId: mockOrder.orderId,
        message: 'Local Dev Mock Mode credit applied to your demo wallet.',
      });
      setMockOrder(null);
      toast.success('Demo wallet credited (Mock Mode)');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Mock credit failed');
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    const isSuccess = result.status === 'success';
    return (
      <div className="max-w-md mx-auto bg-white dark:bg-navy-900 rounded-3xl p-8 shadow-card text-center border border-slate-100 dark:border-navy-800">
        {isSuccess ? (
          <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
        ) : (
          <XCircle className="w-14 h-14 text-rose-500 mx-auto" />
        )}
        <h2 className="text-2xl font-bold mt-4">{isSuccess ? 'Top-Up Successful' : 'Payment Failed'}</h2>
        <p className="text-3xl font-extrabold text-brand-600 mt-2">{formatINR(result.amountPaise)}</p>
        <p className="text-sm text-slate-500 mt-2">{result.message}</p>
        <p className="text-xs font-mono text-slate-400 mt-2">Order: {result.orderId}</p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => setResult(null)}
            className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-semibold"
          >
            Add More
          </button>
          <button
            onClick={() => navigate('/wallet')}
            className="flex-1 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
          >
            Go to Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto bg-white dark:bg-navy-900 rounded-3xl p-6 sm:p-8 shadow-card border border-slate-100 dark:border-navy-800 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
          <CreditCard className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold">Add Demo Money</h1>
          <p className="text-xs text-slate-500">Razorpay Test Mode • Academic Simulation Only</p>
        </div>
      </div>

      <form onSubmit={handleCreateOrder} className="space-y-5">
        <div>
          <label className="block text-sm font-medium mb-1.5">Enter Amount (INR)</label>
          <input
            type="number"
            min="10"
            max="50000"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-3 text-2xl font-bold rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="grid grid-cols-4 gap-2">
          {PRESETS.map((val) => (
            <button
              type="button"
              key={val}
              onClick={() => setAmount(String(val))}
              className="py-2 rounded-xl border border-slate-200 dark:border-navy-700 hover:border-brand-500 text-xs font-semibold transition"
            >
              +₹{val}
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold transition disabled:opacity-60"
        >
          <PlusCircle className="w-4 h-4" />
          {loading ? 'Initializing...' : `Proceed to Add ₹${Number(amount || 0).toFixed(2)}`}
        </button>
      </form>

      <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 text-xs flex gap-2.5">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          This is a <strong>Test Mode</strong> academic simulation. No real bank funds are charged or withdrawn.
        </span>
      </div>

      {/* Clearly Labelled Local Dev Mock Modal */}
      {mockOrder && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <span className="inline-block px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 text-[11px] font-bold">
              LOCAL DEV MOCK MODE
            </span>
            <h3 className="text-lg font-bold">Simulated Gateway Checkout</h3>
            <p className="text-xs text-slate-500">
              Razorpay test keys are not set in <code>server/.env</code>. Simulate a test payment outcome for{' '}
              <strong>{formatINR(mockOrder.amount)}</strong>:
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => handleMockComplete(false)}
                className="flex-1 py-2.5 rounded-xl border border-rose-500/40 text-rose-500 text-sm font-semibold"
              >
                Simulate Failure
              </button>
              <button
                disabled={loading}
                onClick={() => handleMockComplete(true)}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
              >
                Simulate Success
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}