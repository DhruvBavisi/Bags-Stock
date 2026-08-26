import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/', icon: '🏠', label: 'Dashboard', end: true },
  { to: '/inventory', icon: '📦', label: 'Inventory', end: false },
  { to: '/orders', icon: '🧾', label: 'Orders', end: false },
  { to: '/settings', icon: '⚙️', label: 'Settings', end: false },
];

export function TabBar() {
  return (
    <nav className="tabbar">
      {TABS.map(t => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="ic">{t.icon}</span>
          <span>{t.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
