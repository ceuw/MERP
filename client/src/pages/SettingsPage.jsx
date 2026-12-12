import { useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { api } from '../api/client.js';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const payload = { name: name.trim(), email: email.trim() };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      await api.patch('/auth/profile', payload);
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Profile updated.');
    } catch (err) {
      setError(err.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Manage your account details."
      />

      <div className="card p-5 sm:p-6 max-w-2xl">
        <h2 className="text-base font-semibold text-[var(--text)]">Profile</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Update your name, email, or password.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="label" htmlFor="name">Name</label>
            <input
              id="name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="pt-2 border-t border-[var(--border)]">
            <p className="text-sm font-medium text-[var(--text)]">Change password</p>
            <p className="mt-1 text-xs text-[var(--muted)]">Leave blank to keep your current password.</p>
          </div>

          <div>
            <label className="label" htmlFor="currentPassword">Current password</label>
            <input
              id="currentPassword"
              type="password"
              className="input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <div>
            <label className="label" htmlFor="newPassword">New password</label>
            <input
              id="newPassword"
              type="password"
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="At least 8 characters"
            />
          </div>

          {message && (
            <div className="rounded-xl border border-[#d7eadf] bg-[#f3faf6] px-4 py-3 text-sm text-[var(--success)]">
              {message}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">
              {error}
            </div>
          )}

          <div className="pt-2">
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>

      <div className="card p-5 sm:p-6 max-w-2xl mt-4">
        <h2 className="text-base font-semibold text-[var(--text)]">Appearance</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Choose how the ERP looks on this device.</p>
        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--text)]">Theme</p>
            <p className="text-xs text-[var(--muted)]">{theme === 'dark' ? 'Dark mode' : 'Light mode'}</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={toggleTheme}>
            {theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
          </button>
        </div>
      </div>

      <div className="card p-5 sm:p-6 max-w-2xl mt-4">
        <h2 className="text-base font-semibold text-[var(--text)]">Business</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--muted)]">Business name</dt>
            <dd className="font-medium text-[var(--text)]">Dial-Up Closet</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--muted)]">Location</dt>
            <dd className="font-medium text-[var(--text)] text-right">Bongaigaon, Assam, India</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--muted)]">Currency</dt>
            <dd className="font-medium text-[var(--text)]">INR (₹)</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
