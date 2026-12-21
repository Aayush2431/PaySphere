import { useEffect, useState } from 'react';
import { Download, Copy, Check, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function ReceiveMoneyPage() {
  const [qr, setQr] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .get('/qr/my-code')
      .then((res) => setQr(res.data.data))
      .catch(() => toast.error('Failed to generate QR code'))
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = () => {
    if (!qr?.qrCodeId) return;
    navigator.clipboard.writeText(qr.qrCodeId);
    setCopied(true);
    toast.success('PaySphere QR ID copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!qr?.qrImageDataUrl) return;
    const link = document.createElement('a');
    link.href = qr.qrImageDataUrl;
    link.download = `PaySphere_QR_${qr.owner.username}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('QR code downloaded');
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Generating your secure QR code...</div>;
  }

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-navy-900 rounded-3xl p-6 sm:p-8 shadow-card border border-slate-100 dark:border-navy-800 text-center">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-600/10 text-brand-600 dark:text-brand-400 text-xs font-semibold mb-4">
        <ShieldCheck className="w-4 h-4" /> PaySphere Verified QR
      </div>

      <h1 className="text-xl font-bold text-navy-900 dark:text-white">{qr?.owner?.fullName}</h1>
      <p className="text-sm text-slate-500">@{qr?.owner?.username}</p>

      <div className="my-6 p-4 bg-white rounded-2xl inline-block border-2 border-slate-100 shadow-sm">
        {qr?.qrImageDataUrl && (
          <img src={qr.qrImageDataUrl} alt="My PaySphere QR Code" className="w-60 h-60 object-contain" />
        )}
      </div>

      <div className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-800 text-xs font-mono mb-6">
        <span className="truncate text-slate-600 dark:text-slate-300">{qr?.qrCodeId}</span>
        <button onClick={handleCopy} className="text-brand-600 hover:text-brand-500 flex items-center gap-1 font-sans font-semibold">
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <button
        onClick={handleDownload}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold transition"
      >
        <Download className="w-4 h-4" /> Download QR PNG
      </button>

      <p className="text-[11px] text-slate-400 mt-4">
        Only your opaque PaySphere identifier is embedded. No sensitive credentials are exposed.
      </p>
    </div>
  );
}