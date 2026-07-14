import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { exchangeCodeForToken, openMicrosoftLoginWindow, refreshMsaToken } from '../auth/msaAuth';
import { completeMinecraftLogin } from '../auth/xboxAuth';
import { prepareAndLaunch } from '../minecraft/launcher';
import { listReleaseVersions } from '../minecraft/versionManifest';
import { store } from '../store';

/** Wires every renderer-facing IPC channel. Call once from main/index.ts. */
export function registerIpcHandlers(getMainWindow: () => BrowserWindow | null) {
  ipcMain.handle('auth:login', async () => {
    const code = await openMicrosoftLoginWindow();
    const msaTokens = await exchangeCodeForToken(code);
    const session = await completeMinecraftLogin(msaTokens.access_token);

    store.set('account', {
      msRefreshToken: msaTokens.refresh_token,
      minecraftAccessToken: session.accessToken,
      uuid: session.uuid,
      username: session.username,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    });

    return { uuid: session.uuid, username: session.username };
  });

  ipcMain.handle('auth:silentLogin', async () => {
    const account = store.get('account');
    if (!account) return null;

    // Minecraft/Xbox tokens are short-lived; if ours has expired, refresh via
    // the stored MS refresh_token and redo the Xbox/XSTS/Minecraft chain.
    if (Date.now() < account.expiresAt) {
      return { uuid: account.uuid, username: account.username };
    }

    const msaTokens = await refreshMsaToken(account.msRefreshToken);
    const session = await completeMinecraftLogin(msaTokens.access_token);

    store.set('account', {
      msRefreshToken: msaTokens.refresh_token,
      minecraftAccessToken: session.accessToken,
      uuid: session.uuid,
      username: session.username,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    });

    return { uuid: session.uuid, username: session.username };
  });

  ipcMain.handle('auth:logout', async () => {
    store.delete('account');
  });

  ipcMain.handle('versions:list', async () => {
    return listReleaseVersions();
  });

  ipcMain.handle('game:launch', async (_event, versionId: string) => {
    const account = store.get('account');
    if (!account) throw new Error('Not logged in.');

    const gameDirectory = path.join(app.getPath('userData'), 'game');
    await mkdir(gameDirectory, { recursive: true });

    const child = await prepareAndLaunch({
      versionId,
      gameDirectory,
      javaExecutable: 'java', // Assumes Java is on PATH; bundle/download a JRE for a production launcher.
      maxMemoryMb: store.get('maxMemoryMb'),
      auth: {
        accessToken: account.minecraftAccessToken,
        uuid: account.uuid,
        username: account.username,
      },
    });

    const window = getMainWindow();
    child.stdout?.on('data', (chunk) => window?.webContents.send('game:log', chunk.toString()));
    child.stderr?.on('data', (chunk) => window?.webContents.send('game:log', chunk.toString()));
    child.on('exit', (code) => window?.webContents.send('game:exit', code));

    store.set('lastSelectedVersion', versionId);
  });

  ipcMain.handle('background:pick', async () => {
    const window = getMainWindow();
    if (!window) return null;

    const result = await dialog.showOpenDialog(window, {
      title: 'Choose a background image',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const sourcePath = result.filePaths[0];
    const destDir = path.join(app.getPath('userData'), 'backgrounds');
    await mkdir(destDir, { recursive: true });
    const destPath = path.join(destDir, path.basename(sourcePath));
    await copyFile(sourcePath, destPath);

    store.set('backgroundImagePath', destPath);
    return destPath;
  });

  ipcMain.handle('background:get', async () => {
    return store.get('backgroundImagePath') ?? null;
  });
}
