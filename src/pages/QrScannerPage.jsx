import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Upload, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function QrScannerPage() {
  const navigate = useNavigate();
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [manualId, setManualId] = useState('');
  const [resolving, setResolving] = useState(false);

  const stopCamera = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const resolveAndRedirect = async (qrData) => {
    if (resolving) return;
    setResolving(true);
    await stopCamera();

    try {
      const { data } = await api.post('/qr/resolve', { qrData });
      toast.success(`Found ${data.data.recipient.fullName}`);
      navigate('/send', {
        state: { recipient: data.data.recipient, fromQr: true },
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid QR code');
      setResolving(false);
    }
  };

  const startCamera = async () => {
    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('qr-reader');
      }
      setScanning(true);
      await scannerRef.current.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => resolveAndRedirect(decodedText),
        () => {} // Ignore per-frame non-match logs
      );
    } catch {
      setScanning(false);
      toast.error('Camera access denied or unavailable. Try uploading a QR image instead.');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('qr-reader');
      }
      const decodedText = await scannerRef.current.scanFile(file, true);
      await resolveAndRedirect(decodedText);
    } catch {
      toast.error('Could not detect a valid QR code in that image');
    } finally {
      e.target.value = '';
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualId.trim()) return;
    resolveAndRedirect(manualId.trim());
  };

  return (
    <div className="max-w-lg mx-auto bg-white dark:bg-navy-900 rounded-3xl p-6 sm:p-8 shadow-card border border-slate-100 dark:border-navy-800 space-y-6">
      <div className="text-center">
        <div className="w-12 h-12 rounded-2xl bg-brand-600/10 text-brand-600 flex items-center justify-center mx-auto mb-3">
          <QrCode className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold">Scan & Pay</h1>
        <p className="text-sm text-slate-500 mt-1">Scan any PaySphere QR code using your camera or upload a QR image.</p>
      </div>

      {/* Scanner Viewport */}
      <div className="rounded-2xl overflow-hidden bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 min-h-[260px] flex items-center justify-center relative">
        <div id="qr-reader" className="w-full" />
        {!scanning && (
          <p className="text-xs text-slate-400 absolute pointer-events-none">Camera preview will appear here</p>
        )}
      </div>

      {/* Camera & Image Upload Controls */}
      <div className="grid grid-cols-2 gap-3">
        {!scanning ? (
          <button
            onClick={startCamera}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
          >
            <Camera className="w-4 h-4" /> Start Camera
          </button>
        ) : (
          <button
            onClick={stopCamera}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition"
          >
            <CameraOff className="w-4 h-4" /> Stop Camera
          </button>
        )}

        <label className="flex items-center justify-center gap-2 py-3 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-sm font-semibold cursor-pointer transition">
          <Upload className="w-4 h-4" /> Upload QR
          <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
        </label>
      </div>

      {/* Manual Fallback */}
      <form onSubmit={handleManualSubmit} className="pt-4 border-t border-slate-100 dark:border-navy-800 space-y-2">
        <label className="block text-xs font-medium text-slate-500">Or enter PaySphere QR ID manually</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={manualId}
            onChange={(e) => setManualId(e.target.value)}
            placeholder="PS_USR_..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-transparent text-sm outline-none focus:ring-2 focus:ring-brand-500"
          />
          <button
            type="submit"
            disabled={resolving}
            className="px-4 py-2 rounded-xl bg-navy-900 dark:bg-brand-600 text-white text-sm font-semibold disabled:opacity-50"
          >
            Resolve
          </button>
        </div>
      </form>
    </div>
  );
}