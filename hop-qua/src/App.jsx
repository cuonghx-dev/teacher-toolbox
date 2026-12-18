import { useEffect, useMemo, useState } from 'react';
import { getClientId, getStartPage } from './api.js';
import Game from './components/Game.jsx';
import Admin from './components/Admin.jsx';

export default function App() {
  const clientId = useMemo(getClientId, []);
  const [page, setPage] = useState(null);

  useEffect(() => {
    getStartPage().then((p) => setPage(p === 'admin' ? 'admin' : 'game'));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  if (!page) return null;
  return page === 'admin' ? <Admin onBack={() => setPage('game')} /> : <Game clientId={clientId} onAdmin={() => setPage('admin')} />;
}
