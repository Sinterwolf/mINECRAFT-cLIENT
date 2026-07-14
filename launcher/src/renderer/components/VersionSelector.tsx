import React, { useEffect, useState } from 'react';

interface VersionEntry {
  id: string;
  type: string;
  releaseTime: string;
}

export default function VersionSelector({
  selected,
  onChange,
}: {
  selected: string;
  onChange: (versionId: string) => void;
}) {
  const [versions, setVersions] = useState<VersionEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.launcherApi.versions
      .list()
      .then((list: VersionEntry[]) => {
        setVersions(list);
        if (!selected && list.length > 0) onChange(list[0].id);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <p>Loading versions...</p>;

  return (
    <label className="version-selector">
      Version:
      <select value={selected} onChange={(e) => onChange(e.target.value)}>
        {versions.map((version) => (
          <option key={version.id} value={version.id}>
            {version.id}
          </option>
        ))}
      </select>
    </label>
  );
}
