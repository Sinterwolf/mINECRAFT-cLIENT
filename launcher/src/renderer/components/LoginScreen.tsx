import React, { useState } from 'react';
import type { Account } from '../App';

export default function LoginScreen({ onLoggedIn }: { onLoggedIn: (account: Account) => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const account = await window.launcherApi.auth.login();
      onLoggedIn(account);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      <h1>Custom MC Launcher</h1>
      <p>Sign in with your Microsoft account to continue.</p>
      <button className="primary-button" onClick={handleLogin} disabled={loading}>
        {loading ? 'Signing in...' : 'Sign in with Microsoft'}
      </button>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
