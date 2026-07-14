import {
  MC_ENTITLEMENTS_URL,
  MC_LOGIN_WITH_XBOX_URL,
  MC_PROFILE_URL,
  XBL_AUTH_URL,
  XSTS_AUTH_URL,
} from '../constants';

export interface XboxLiveToken {
  Token: string;
  userHash: string;
}

export interface McAuthResult {
  minecraftAccessToken: string;
  minecraftAccessTokenExpiresIn: number;
}

export interface McProfile {
  id: string; // UUID, no dashes
  name: string; // in-game username
}

/** Step 2: exchange the Microsoft access_token for an Xbox Live (XBL) token. */
export async function authenticateWithXboxLive(msAccessToken: string): Promise<XboxLiveToken> {
  const response = await fetch(XBL_AUTH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      Properties: {
        AuthMethod: 'RPS',
        SiteName: 'user.auth.xboxlive.com',
        // MS OAuth access tokens are passed to Xbox Live prefixed like this.
        RpsTicket: `d=${msAccessToken}`,
      },
      RelyingParty: 'http://auth.xboxlive.com',
      TokenType: 'JWT',
    }),
  });

  if (!response.ok) {
    throw new Error(`Xbox Live authentication failed (${response.status}): ${await response.text()}`);
  }

  const data = await response.json();
  return {
    Token: data.Token,
    userHash: data.DisplayClaims.xui[0].uhs,
  };
}

/** Step 3: authorize the XBL token for the Minecraft relying party, via XSTS. */
export async function authorizeXsts(xblToken: string): Promise<XboxLiveToken> {
  const response = await fetch(XSTS_AUTH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      Properties: {
        SandboxId: 'RETAIL',
        UserTokens: [xblToken],
      },
      RelyingParty: 'rp://api.minecraftservices.com/',
      TokenType: 'JWT',
    }),
  });

  if (response.status === 401) {
    const data = await response.json();
    // XErr 2148916233 = no Xbox account; 2148916238 = child account needs family linking, etc.
    throw new Error(`XSTS authorization rejected (XErr ${data.XErr}): ${data.Message}`);
  }
  if (!response.ok) {
    throw new Error(`XSTS authorization failed (${response.status}): ${await response.text()}`);
  }

  const data = await response.json();
  return {
    Token: data.Token,
    userHash: data.DisplayClaims.xui[0].uhs,
  };
}

/** Step 4: trade the XSTS token + user hash for a Minecraft Services access token. */
export async function loginWithXbox(xsts: XboxLiveToken): Promise<McAuthResult> {
  const response = await fetch(MC_LOGIN_WITH_XBOX_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      identityToken: `XBL3.0 x=${xsts.userHash};${xsts.Token}`,
    }),
  });

  if (!response.ok) {
    throw new Error(`Minecraft login failed (${response.status}): ${await response.text()}`);
  }

  const data = await response.json();
  return {
    minecraftAccessToken: data.access_token,
    minecraftAccessTokenExpiresIn: data.expires_in,
  };
}

/** Confirms the account actually owns Minecraft (not just an XSTS-valid MS account). */
export async function ownsMinecraft(minecraftAccessToken: string): Promise<boolean> {
  const response = await fetch(MC_ENTITLEMENTS_URL, {
    headers: { Authorization: `Bearer ${minecraftAccessToken}` },
  });
  if (!response.ok) return false;
  const data = await response.json();
  return Array.isArray(data.items) && data.items.length > 0;
}

/** Step 5: fetch the player's UUID + username to use in launch arguments. */
export async function fetchMinecraftProfile(minecraftAccessToken: string): Promise<McProfile> {
  const response = await fetch(MC_PROFILE_URL, {
    headers: { Authorization: `Bearer ${minecraftAccessToken}` },
  });

  if (!response.ok) {
    throw new Error(`Fetching Minecraft profile failed (${response.status}): ${await response.text()}`);
  }

  const data = await response.json();
  return { id: data.id, name: data.name };
}

/** Runs the full chain from a Microsoft access token down to a ready-to-launch profile. */
export async function completeMinecraftLogin(msAccessToken: string) {
  const xbl = await authenticateWithXboxLive(msAccessToken);
  const xsts = await authorizeXsts(xbl.Token);
  const mc = await loginWithXbox(xsts);

  const owned = await ownsMinecraft(mc.minecraftAccessToken);
  if (!owned) {
    throw new Error('This Microsoft account does not own a copy of Minecraft.');
  }

  const profile = await fetchMinecraftProfile(mc.minecraftAccessToken);

  return {
    accessToken: mc.minecraftAccessToken,
    uuid: profile.id,
    username: profile.name,
  };
}
