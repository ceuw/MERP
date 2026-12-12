import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const BusinessContext = createContext(null);

const defaults = {
  businessName: 'Dial-Up Closet',
  location: 'Bongaigaon, Assam, India',
  currency: 'INR (₹)',
};

export function BusinessProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [settings, setSettings] = useState(defaults);
  const [loading, setLoading] = useState(false);

  const refreshBusinessSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/business');
      const next = { ...defaults, ...(res.data.settings || {}) };
      setSettings(next);
      return next;
    } catch {
      return settings;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshBusinessSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.title = `${settings.businessName} ERP`;
  }, [settings.businessName]);

  const value = useMemo(
    () => ({ settings, loading, refreshBusinessSettings, setSettings }),
    [settings, loading]
  );

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error('useBusiness must be used within BusinessProvider');
  return ctx;
}
