import Store from 'electron-store';

interface StoredAccount {
  msRefreshToken: string;
  minecraftAccessToken: string;
  uuid: string;
  username: string;
  expiresAt: number;
}

interface LauncherSettings {
  account?: StoredAccount;
  backgroundImagePath?: string;
  maxMemoryMb?: number;
  lastSelectedVersion?: string;
}

/**
 * Persisted launcher settings + session. In production, consider layering
 * OS-keychain encryption (e.g. via `keytar`) around the refresh token instead
 * of relying solely on electron-store's plaintext JSON file.
 */
export const store = new Store<LauncherSettings>({
  name: 'launcher-settings',
  defaults: {
    maxMemoryMb: 4096,
  },
});
