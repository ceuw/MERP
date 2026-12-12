import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-sm font-medium text-[var(--muted)]">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-[var(--text)]">Page not found</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">The page you’re looking for doesn’t exist.</p>
        <Link to="/" className="btn btn-primary mt-6 inline-flex">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
