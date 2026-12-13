import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useApi } from './lib/api.js';
import { useAuth } from './lib/auth.jsx';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import Overview from './pages/Overview.jsx';
import Subscriptions from './pages/Subscriptions.jsx';
import Seats from './pages/Seats.jsx';
import Alerts from './pages/Alerts.jsx';
import Approvals from './pages/Approvals.jsx';
import Clients from './pages/Clients.jsx';
import Landing from './pages/Landing.jsx';
import SignIn from './pages/SignIn.jsx';
import SignUp from './pages/SignUp.jsx';
import WorkspaceLayout from './workspace/WorkspaceLayout.jsx';
import WorkspaceHome from './workspace/WorkspaceHome.jsx';
import WorkspaceSubscriptions from './workspace/WorkspaceSubscriptions.jsx';
import WorkspaceSettings from './workspace/WorkspaceSettings.jsx';
import WorkspaceAnalysis from './workspace/WorkspaceAnalysis.jsx';

const ClientContext = createContext({ clientId: 'all', setClientId: () => {}, clients: [] });

export const useClientFilter = () => useContext(ClientContext);

function DemoScreen() {
  const [clientId, setClientId] = useState('all');
  const { data: clients } = useApi('/api/clients');
  const { data: counts } = useApi(`/api/counts?clientId=${clientId}`);

  const value = useMemo(
    () => ({ clientId, setClientId, clients: clients || [] }),
    [clientId, clients],
  );

  return (
    <ClientContext.Provider value={value}>
      <div className="min-h-screen">
        <Sidebar counts={counts} />
        <div className="lg:pl-[252px]">
          <TopBar />
          <main className="mx-auto w-full max-w-[1320px] px-4 pb-20 pt-5 sm:px-6 lg:px-10">
            <Outlet />
          </main>
        </div>
      </div>
    </ClientContext.Provider>
  );
}

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center">
      <p className="text-sm text-ink-muted">Loading…</p>
    </div>
  );
}

function Home() {
  const { user } = useAuth();
  if (user === undefined) return <Splash />;
  return user ? <Navigate to="/workspace" replace /> : <Landing />;
}

export default function App() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />

      {/* The seeded agency portfolio stays available as a read-only sample. */}
      <Route element={<DemoScreen />}>
        <Route path="/demo" element={<Overview />} />
        <Route path="/subscriptions" element={<Subscriptions />} />
        <Route path="/seats" element={<Seats />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/approvals" element={<Approvals />} />
        <Route path="/clients" element={<Clients />} />
      </Route>

      <Route path="/workspace" element={<WorkspaceLayout />}>
        <Route index element={<WorkspaceHome />} />
        <Route path="subscriptions" element={<WorkspaceSubscriptions />} />
        <Route path="settings" element={<WorkspaceSettings />} />
        <Route path="analysis" element={<WorkspaceAnalysis />} />
      </Route>

      <Route path="*" element={<Home />} />
    </Routes>
  );
}
