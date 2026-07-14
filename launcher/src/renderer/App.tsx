import React, { useEffect, useState } from 'react';
import Dashboard from './components/Dashboard';
import LoginScreen from './components/LoginScreen';

export interface Account {
  uuid: string;
  username: string;
}

export default function App() {
  const [account, setAccount] = useState<Account | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    window.launcherApi.auth
      .silentLogin()
      .then(setAccount)
      .finally(() => setCheckingSession(false));
  }, []);

  if (checkingSession) {
    return <div className="app-loading">Loading...</div>;
  }

  if (!account) {
    return <LoginScreen onLoggedIn={setAccount} />;
  }

  return <Dashboard account={account} onLogout={() => setAccount(null)} />;
}
