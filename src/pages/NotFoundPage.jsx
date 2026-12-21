import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-navy-950 p-6 text-center">
      <h1 className="text-6xl font-extrabold text-brand-600">404</h1>
      <p className="mt-2 text-lg font-semibold">Page not found</p>
      <Link to="/" className="mt-6 px-6 py-2.5 rounded-xl bg-brand-600 text-white font-semibold">
        Return Home
      </Link>
    </div>
  );
}