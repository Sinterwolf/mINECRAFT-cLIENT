import React, { useEffect, useState } from 'react';

/** Lets the user pick a local image file and applies it as the dashboard background. */
export default function BackgroundPicker() {
  const [imagePath, setImagePath] = useState<string | null>(null);

  useEffect(() => {
    window.launcherApi.background.get().then(setImagePath);
  }, []);

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    root.style.backgroundImage = imagePath ? `url(file://${imagePath})` : '';
  }, [imagePath]);

  const handlePick = async () => {
    const path = await window.launcherApi.background.pick();
    if (path) setImagePath(path);
  };

  return (
    <button className="secondary-button" onClick={handlePick}>
      Change background
    </button>
  );
}
