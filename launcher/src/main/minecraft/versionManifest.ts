import { VERSION_MANIFEST_URL } from '../constants';
import { VersionDetails, VersionManifest } from './types';

let cachedManifest: VersionManifest | null = null;

/** Fetches the list of every release/snapshot Mojang has ever shipped. Powers the version dropdown. */
export async function fetchVersionManifest(forceRefresh = false): Promise<VersionManifest> {
  if (cachedManifest && !forceRefresh) return cachedManifest;

  const response = await fetch(VERSION_MANIFEST_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch version manifest: ${response.status}`);
  }

  cachedManifest = (await response.json()) as VersionManifest;
  return cachedManifest;
}

/** Fetches the full version JSON (libraries, download URLs, launch arguments) for one version id. */
export async function fetchVersionDetails(versionId: string): Promise<VersionDetails> {
  const manifest = await fetchVersionManifest();
  const entry = manifest.versions.find((v) => v.id === versionId);
  if (!entry) throw new Error(`Unknown version id: ${versionId}`);

  const response = await fetch(entry.url);
  if (!response.ok) {
    throw new Error(`Failed to fetch version details for ${versionId}: ${response.status}`);
  }

  return (await response.json()) as VersionDetails;
}

/** Convenience helper for the version selector UI: releases only, newest first. */
export async function listReleaseVersions() {
  const manifest = await fetchVersionManifest();
  return manifest.versions.filter((v) => v.type === 'release');
}
