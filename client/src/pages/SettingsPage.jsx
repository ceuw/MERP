import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { api } from '../api/client.js';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { settings, refreshBusinessSettings } = useBusiness();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const currencyOptions = ['INR (₹)', 'USD ($)', 'EUR (€)', 'GBP (£)', 'AED (د.إ)', 'BDT (৳)', 'NPR (रू)'];
  const [businessName, setBusinessName] = useState(settings.businessName || '');
  const [location, setLocation] = useState(settings.location || '');
  const [currency, setCurrency] = useState(settings.currency || 'INR (₹)');
  const [savingBusiness, setSavingBusiness] = useState(false);
  const [businessMessage, setBusinessMessage] = useState('');
  const [businessError, setBusinessError] = useState('');

  useEffect(() => {
    setBusinessName(settings.businessName || '');
    setLocation(settings.location || '');
    setCurrency(settings.currency || 'INR (₹)');
  }, [settings.businessName, settings.location, settings.currency]);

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

  const handleBusinessSubmit = async (e) => {
    e.preventDefault();
    setBusinessMessage('');
    setBusinessError('');
    setSavingBusiness(true);
    try {
      await api.patch('/settings/business', {
        businessName: businessName.trim(),
        location: location.trim(),
        currency: currency.trim(),
      });
      await refreshBusinessSettings();
      setBusinessMessage('Business settings updated.');
    } catch (err) {
      setBusinessError(err.message || 'Could not update business settings');
    } finally {
      setSavingBusiness(false);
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
            <div className="rounded-xl border border-[color-mix(in_srgb,var(--success)_30%,transparent)] bg-[color-mix(in_srgb,var(--success)_10%,transparent)] px-4 py-3 text-sm text-[var(--success)]">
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
        <p className="mt-1 text-sm text-[var(--muted)]">Update business details shown across the ERP.</p>
        <form onSubmit={handleBusinessSubmit} className="mt-5 space-y-4">
          <div>
            <label className="label" htmlFor="businessName">Business name</label>
            <input id="businessName" className="input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="location">Location</label>
            <input id="location" className="input" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="currency">Currency</label>
            <select id="currency" className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {!currencyOptions.includes(currency) && currency && <option value={currency}>{currency}</option>}
              {currencyOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {businessMessage && <div className="rounded-xl border border-[color-mix(in_srgb,var(--success)_30%,transparent)] bg-[color-mix(in_srgb,var(--success)_10%,transparent)] px-4 py-3 text-sm text-[var(--success)]">{businessMessage}</div>}
          {businessError && <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">{businessError}</div>}
          <div className="pt-2">
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={savingBusiness}>
              {savingBusiness ? 'Saving...' : 'Save business settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
