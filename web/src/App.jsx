import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useApi } from './lib/api.js';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import Overview from './pages/Overview.jsx';
import Subscriptions from './pages/Subscriptions.jsx';
import Seats from './pages/Seats.jsx';
import Alerts from './pages/Alerts.jsx';
import Approvals from './pages/Approvals.jsx';
import Clients from './pages/Clients.jsx';

const ClientContext = createContext({ clientId: 'all', setClientId: () => {}, clients: [] });

export const useClientFilter = () => useContext(ClientContext);

export default function App() {
  const [clientId, setClientId] = useState('all');
  const { data: clients } = useApi('/api/clients');
  const { data: counts } = useApi(`/api/counts?clientId=${clientId}`);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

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
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/subscriptions" element={<Subscriptions />} />
              <Route path="/seats" element={<Seats />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/approvals" element={<Approvals />} />
              <Route path="/clients" element={<Clients />} />
              <Route path="*" element={<Overview />} />
            </Routes>
          </main>
        </div>
      </div>
    </ClientContext.Provider>
  );
}
