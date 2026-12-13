import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  ShoppingBag,
  Users,
  Truck,
  Receipt,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Store,
  Sun,
  Moon,
  Wallet,
  BookOpen,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/purchases', label: 'Purchases', icon: ShoppingBag },
  { to: '/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/capital', label: 'Capital', icon: Wallet },
  { to: '/accounting', label: 'Accounting', icon: BookOpen },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const mobilePrimary = ['/', '/inventory', '/orders'];

function NavIconLink({ to, label, icon: Icon, onClick, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
          isActive
            ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
            : 'text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
        }`
      }
    >
      <Icon size={20} strokeWidth={1.8} />
      <span>{label}</span>
    </NavLink>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { settings } = useBusiness();
  const navigate = useNavigate();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const primaryItems = navItems.filter((i) => mobilePrimary.includes(i.to));
  const moreItems = navItems.filter((i) => !mobilePrimary.includes(i.to));

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:w-64 md:border-r md:border-[var(--border)] md:bg-[var(--surface)]">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-[var(--border)]">
          <div className="w-9 h-9 rounded-xl bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center">
            <Store size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight leading-tight">{settings.businessName}</p>
            <p className="text-[11px] text-[var(--muted)] leading-tight">ERP</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavIconLink
              key={item.to}
              to={item.to}
              label={item.label}
              icon={item.icon}
              end={item.to === '/'}
            />
          ))}
        </nav>

        <div className="p-3 border-t border-[var(--border)]">
          <div className="px-3 py-2 mb-2">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-[var(--muted)] truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[var(--muted)] hover:bg-[var(--surface-muted)] min-h-[44px]"
          >
            <LogOut size={20} strokeWidth={1.8} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="md:pl-64 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-14 md:h-16 bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur border-b border-[var(--border)] px-4 md:px-6 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div className="md:hidden w-8 h-8 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center flex-shrink-0">
              <Store size={16} />
            </div>
            <div className="min-w-0 md:hidden">
              <p className="text-sm font-semibold tracking-tight truncate">{settings.businessName}</p>
            </div>
            <div className="hidden md:block min-w-0">
              <p className="text-sm text-[var(--muted)] truncate">
                Welcome back, <span className="text-[var(--text)] font-medium">{user?.name?.split(' ')[0] || 'there'}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-[var(--muted)] hover:bg-[var(--surface-muted)]"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              onClick={handleLogout}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[var(--muted)] hover:bg-[var(--surface-muted)]"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 pb-28 md:pb-8">
          <div className="container-page">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-30 print:hidden">
        <liquid-glass shape="rect" radius="24" scheme="auto" style={{ display: 'block', borderRadius: '24px' }}>
          <div className="grid grid-cols-4 gap-1 px-2 py-1.5 bg-[color-mix(in_srgb,var(--surface)_55%,transparent)] rounded-[24px] border border-[color-mix(in_srgb,var(--border)_70%,transparent)] backdrop-blur-sm">
            {primaryItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-1 py-2 rounded-2xl min-h-[56px] text-[11px] font-medium transition-colors ${
                      isActive ? 'text-[var(--text)] bg-[color-mix(in_srgb,var(--surface-muted)_85%,transparent)]' : 'text-[var(--muted)]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={22} strokeWidth={isActive ? 2 : 1.7} />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}

            <button
              onClick={() => setMoreOpen((v) => !v)}
              className={`flex flex-col items-center justify-center gap-1 py-2 rounded-2xl min-h-[56px] text-[11px] font-medium transition-colors ${
                moreOpen || moreItems.some((i) => location.pathname === i.to)
                  ? 'text-[var(--text)] bg-[color-mix(in_srgb,var(--surface-muted)_85%,transparent)]'
                  : 'text-[var(--muted)]'
              }`}
              aria-label="More"
            >
              {moreOpen ? <X size={22} strokeWidth={1.8} /> : <Menu size={22} strokeWidth={1.8} />}
              <span>More</span>
            </button>
          </div>
        </liquid-glass>
      </nav>

      {/* Mobile "More" sheet */}
      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <button
            className="absolute inset-0 bg-black/30"
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
          />
          <div className="absolute left-3 right-3 bottom-[calc(96px+env(safe-area-inset-bottom))] bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-lg p-3 max-h-[70vh] overflow-y-auto">
            <p className="px-3 pt-2 pb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              More
            </p>
            <div className="grid grid-cols-1 gap-1">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className={`flex items-center gap-3 px-3 py-3 rounded-xl min-h-[48px] text-sm font-medium ${
                      active ? 'bg-[var(--primary)] text-[var(--primary-contrast)]' : 'text-[var(--text)] hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <Icon size={20} strokeWidth={1.8} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
            <div className="mt-3 pt-3 border-t border-[var(--border)] px-3 py-2">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-[var(--muted)] truncate">{user?.email}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
