import { NavLink } from 'react-router-dom';
import { useSession } from '../lib/auth';
import { supabase } from '../lib/supabase';

const NAV = [
  { to: '/', icon: '◧', label: 'Dashboard', end: true },
  { to: '/inventory', icon: '▤', label: 'Inventory', end: false },
  { to: '/orders', icon: '▦', label: 'Orders', end: false },
  { to: '/settings', icon: '◇', label: 'Settings', end: false },
];

export function Sidebar() {
  const { session } = useSession();
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="spark" />
        <span className="bt"><b>Bag Inventory</b><span>Graphite Co.</span></span>
      </div>
      <nav className="nav">
        {NAV.map(n => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="ic">{n.icon}</span>{n.label}
          </NavLink>
        ))}
      </nav>
      <div className="rail-foot">
        <div className="who">{session?.user.email}</div>
        <button onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    </aside>
  );
}
