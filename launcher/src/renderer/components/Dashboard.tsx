import React, { useEffect, useState } from 'react';
import type { Account } from '../App';
import BackgroundPicker from './BackgroundPicker';
import VersionSelector from './VersionSelector';

export default function Dashboard({ account, onLogout }: { account: Account; onLogout: () => void }) {
  const [selectedVersion, setSelectedVersion] = useState('');
  const [launching, setLaunching] = useState(false);
  const [logLines, setLogLines] = useState<string[]>([]);

  useEffect(() => {
    const offLog = window.launcherApi.game.onLog((line) => setLogLines((prev) => [...prev.slice(-200), line]));
    const offExit = window.launcherApi.game.onExit(() => setLaunching(false));
    return () => {
      offLog();
      offExit();
    };
  }, []);

  const handlePlay = async () => {
    setLaunching(true);
    setLogLines([]);
    try {
      await window.launcherApi.game.launch(selectedVersion);
    } catch (err) {
      setLogLines((prev) => [...prev, `Launch failed: ${err instanceof Error ? err.message : String(err)}`]);
      setLaunching(false);
    }
  };

  const handleLogout = async () => {
    await window.launcherApi.auth.logout();
    onLogout();
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <span>
          Signed in as <strong>{account.username}</strong>
        </span>
        <button className="link-button" onClick={handleLogout}>
          Sign out
        </button>
      </header>

      <div className="dashboard-controls">
        <VersionSelector selected={selectedVersion} onChange={setSelectedVersion} />
        <BackgroundPicker />
        <button className="primary-button" onClick={handlePlay} disabled={launching || !selectedVersion}>
          {launching ? 'Launching...' : 'Play'}
        </button>
      </div>

      <pre className="log-output">{logLines.join('\n')}</pre>
    </div>
  );
}
