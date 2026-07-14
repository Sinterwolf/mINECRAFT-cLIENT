import { BrowserWindow } from 'electron';
import { MS_AUTHORIZE_URL, MS_TOKEN_URL, MSAL_CLIENT_ID, REDIRECT_URI } from '../constants';

export interface MsaTokenResponse {
  token_type: string;
  scope: string;
  expires_in: number;
  access_token: string;
  refresh_token: string;
}

/**
 * Opens a real Chromium window against Microsoft's own login page and waits
 * for it to redirect to the "native client" redirect URI, which is
 * Microsoft's documented mechanism for capturing an auth code in desktop
 * apps without running a local loopback HTTP server.
 */
export function openMicrosoftLoginWindow(): Promise<string> {
  return new Promise((resolve, reject) => {
    const authWindow = new BrowserWindow({
      width: 500,
      height: 650,
      show: true,
      title: 'Sign in to Microsoft',
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
      },
    });

    const handleUrl = (url: string) => {
      if (!url.startsWith(REDIRECT_URI)) return;

      const parsed = new URL(url);
      const code = parsed.searchParams.get('code');
      const error = parsed.searchParams.get('error_description');

      if (code) {
        resolve(code);
        authWindow.close();
      } else if (error) {
        reject(new Error(error));
        authWindow.close();
      }
    };

    authWindow.webContents.on('will-redirect', (_event, url) => handleUrl(url));
    authWindow.webContents.on('will-navigate', (_event, url) => handleUrl(url));

    authWindow.on('closed', () => {
      reject(new Error('Login window was closed before authentication completed.'));
    });

    authWindow.loadURL(MS_AUTHORIZE_URL);
  });
}

/** Exchanges the authorization code from the login window for MS tokens. */
export async function exchangeCodeForToken(code: string): Promise<MsaTokenResponse> {
  const body = new URLSearchParams({
    client_id: MSAL_CLIENT_ID,
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
  });

  return postForm(body);
}

/** Uses a stored refresh_token to get a new access_token without showing the login window. */
export async function refreshMsaToken(refreshToken: string): Promise<MsaTokenResponse> {
  const body = new URLSearchParams({
    client_id: MSAL_CLIENT_ID,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  return postForm(body);
}

async function postForm(body: URLSearchParams): Promise<MsaTokenResponse> {
  const response = await fetch(MS_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!response.ok) {
    throw new Error(`Microsoft token endpoint returned ${response.status}: ${await response.text()}`);
  }

  return response.json() as Promise<MsaTokenResponse>;
}
