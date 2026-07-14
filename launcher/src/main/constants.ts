/** Azure AD app registration client ID. Copy .env.example -> .env and fill this in. */
export const MSAL_CLIENT_ID = process.env.MSAL_CLIENT_ID ?? '00000000-0000-0000-0000-000000000000';

/** Microsoft's documented redirect for native/desktop apps -- no local server needed. */
export const REDIRECT_URI = 'https://login.microsoftonline.com/common/oauth2/nativeclient';

/** Delegated scopes needed to read the account's basic profile + refresh silently. */
export const MSAL_SCOPES = ['XboxLive.signin', 'offline_access'];

export const MS_AUTHORIZE_URL =
  `https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize` +
  `?client_id=${MSAL_CLIENT_ID}` +
  `&response_type=code` +
  `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
  `&response_mode=query` +
  `&scope=${encodeURIComponent(MSAL_SCOPES.join(' '))}`;

export const MS_TOKEN_URL = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token';

export const XBL_AUTH_URL = 'https://user.auth.xboxlive.com/user/authenticate';
export const XSTS_AUTH_URL = 'https://xsts.auth.xboxlive.com/xsts/authorize';
export const MC_LOGIN_WITH_XBOX_URL = 'https://api.minecraftservices.com/authentication/login_with_xbox';
export const MC_PROFILE_URL = 'https://api.minecraftservices.com/minecraft/profile';
export const MC_ENTITLEMENTS_URL = 'https://api.minecraftservices.com/entitlements/mcstore';

export const VERSION_MANIFEST_URL = 'https://launchermeta.mojang.com/mc/game/version_manifest_v2.json';

export const LAUNCHER_NAME = 'CustomMCLauncher';
export const LAUNCHER_VERSION = '0.1.0';
