import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useSession } from './lib/auth';
import { Sidebar } from './components/Sidebar';
import { TabBar } from './components/TabBar';
import { RealtimeInvalidator } from './lib/realtime';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Inventory } from './pages/Inventory';
import { ProductDetail } from './pages/ProductDetail';
import { Orders } from './pages/Orders';
import { Settings } from './pages/Settings';

function Protected() {
  const { session, loading } = useSession();
  const loc = useLocation();
  if (loading) return <div className="app"><div className="main"><div className="center"><div className="spinner" /></div></div></div>;
  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <Outlet />;
}

/** Desktop: carbon side rail + main column. Mobile: main column only (tabs added per-route). */
function AuthedLayout() {
  return (
    <div className="app">
      <RealtimeInvalidator />
      <Sidebar />
      <main className="main"><Outlet /></main>
    </div>
  );
}

/** The four primary tabs also show the bottom tab bar on mobile. */
function TabLayout() {
  return (<><Outlet /><TabBar /></>);
}

export function App() {
  const { session } = useSession();
  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <Login />} />
      <Route element={<Protected />}>
        <Route element={<AuthedLayout />}>
          <Route element={<TabLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="orders" element={<Orders />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="product/:id" element={<ProductDetail />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
