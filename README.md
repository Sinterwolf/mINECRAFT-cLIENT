# Custom Minecraft Launcher & Client

A from-scratch Minecraft launcher (Electron/TypeScript) plus a companion
Fabric client-side mod (Java) that adds a custom main menu, an in-game HUD,
and a tabbed settings screen.

This repo is split into two independently-buildable projects:

```
launcher/   Phase 1 — desktop launcher app (Electron + React + TypeScript)
mod/        Phase 2 — Fabric mod (Java 17, Yarn mappings, Mixin)
```

Everything below is a **phased implementation plan**. Each phase lists the
concrete engineering steps, the logic behind them, and points at the
boilerplate files already in this repo so you can start iterating
immediately.

---

## Phase 1 — External Launcher & Authentication (`/launcher`)

### 1.1 Framework choice: Electron + React + TypeScript

We use **Electron** over JavaFX/PyQt because:
- The Microsoft/Xbox login flow is easiest to implement with a real
  Chromium `BrowserWindow` you can point at `login.live.com` and intercept
  the redirect from — no embedded webview hacks needed.
- Node's ecosystem (`fetch`, `child_process`, `extract-zip`, `electron-store`)
  covers every launcher requirement (downloading, unzipping natives,
  spawning the JVM, persisting settings) with minimal glue code.
- React gives a fast path to a themeable dashboard UI.

Process layout:
- **Main process** (`src/main`) — Node.js context. Owns auth, downloading,
  file system access, and spawning the `java` process. Nothing here is
  exposed directly to the UI.
- **Preload script** (`src/preload`) — the only bridge between main and
  renderer, exposed via `contextBridge` so the renderer never gets raw
  Node/IPC access (security boundary).
- **Renderer** (`src/renderer`) — React UI: login screen, dashboard,
  version selector, background picker.

### 1.2 Microsoft OAuth 2.0 → Xbox Live → Minecraft auth chain

This is the official, publicly documented flow every legitimate third-party
launcher (Prism Launcher, MultiMC forks, etc.) implements. High level:

```
1. User signs in via Microsoft OAuth (authorization code + PKCE flow)
   → short-lived Microsoft access_token + refresh_token

2. POST https://user.auth.xboxlive.com/user/authenticate
   with the MS access_token
   → Xbox Live (XBL) token + user hash

3. POST https://xsts.auth.xboxlive.com/xsts/authorize
   with the XBL token
   → XSTS token (scoped to "rp://api.minecraftservices.com/")

4. POST https://api.minecraftservices.com/authentication/login_with_xbox
   with {userhash}+{XSTS token}
   → Minecraft access_token (this is what launches the game)

5. GET https://api.minecraftservices.com/minecraft/profile
   with the Minecraft access_token
   → UUID + username (also confirms game ownership)
```

Implementation notes (see `launcher/src/main/auth/`):
- We register a **public client app** in the Azure Portal
  (Entra ID → App registrations), enable "Mobile and desktop applications",
  and add the redirect URI `https://login.microsoftonline.com/common/oauth2/nativeclient`
  (Microsoft's official "native client" redirect used for loopback-less
  desktop capture — no local HTTP server required).
- `msaAuth.ts` opens a `BrowserWindow` at the `/authorize` endpoint and
  listens for `will-redirect`/`will-navigate` events; when the URL host
  matches the native-client redirect, we pull `code` out of the query
  string, close the window, and exchange it for tokens at `/token`.
- Refresh tokens are stored (via `electron-store`, optionally you should
  layer OS keychain encryption using `keytar` in production) so the user
  isn't forced to re-login every launch.
- `xboxAuth.ts` implements steps 2–5 verbatim against the documented
  endpoints.

### 1.3 Version manifest, download, and launch

- Fetch `https://launchermeta.mojang.com/mc/game/version_manifest_v2.json`
  → list of `{id, type, url}` for every release/snapshot. This powers the
  **version selector** dropdown (filterable by release/snapshot/beta).
- Fetching a specific version's `url` gives a version JSON with:
  - `downloads.client.url` — the client jar
  - `libraries[]` — each with download info + **rules** (OS-conditional)
  - `assetIndex` — points at the asset index JSON (maps asset names → hashes)
  - `arguments.jvm` / `arguments.game` — the (rule-conditional) argument
    templates using `${placeholders}`
- We download the client jar, all applicable libraries, and natives into a
  shared `.minecraft`-style directory, then substitute placeholders
  (`auth_player_name`, `auth_uuid`, `auth_access_token`, `version_name`,
  `game_directory`, `assets_root`, `assets_index_name`, `classpath`, ...)
  and `spawn()` the `java` binary.
- See `launcher/src/main/minecraft/versionManifest.ts` and `launcher.ts`.

### 1.4 Background image picker

- `dialog.showOpenDialog` filtered to `png/jpg/jpeg/webp`, main process
  copies the chosen file into `userData/backgrounds/`, persists the path
  in `electron-store`, and sends it to the renderer which sets it as a CSS
  `background-image`. See `BackgroundPicker.tsx` + the `set-background`
  IPC handler.

### Suggested build order for Phase 1
1. Scaffold Electron + preload + IPC plumbing (empty windows talking to
   each other) — verify the security boundary works.
2. Implement `msaAuth.ts` end-to-end against your own Azure app
   registration; log the final Minecraft access token to the console.
3. Implement the Xbox/XSTS/Minecraft chain; call `/minecraft/profile` and
   confirm you get your real username/UUID back.
4. Implement the version manifest fetch + version selector dropdown.
5. Implement downloading + launching for one hardcoded version; verify
   vanilla Minecraft actually boots and logs you in.
6. Wire up the dashboard UI (background picker, account card, play button).

---

## Phase 2 — In-Game Client & Custom HUD (`/mod`)

### 2.1 Why Fabric

Fabric is the lightest-weight modern modding toolchain, has first-class
Mixin support out of the box, and its loader/API update fastest after a
new Minecraft release — ideal for a client-side cosmetic/QoL mod. This
boilerplate targets **Minecraft 1.20.4** (Yarn mappings); bump
`gradle.properties` to track newer versions later — the API surface used
here (`HudRenderCallback`, `KeyBindingHelper`, `ClientTickEvents`) is stable
across modern 1.20.x/1.21.x releases.

### 2.2 Project layout

```
mod/
  build.gradle, settings.gradle, gradle.properties   — Loom build config
  src/main/resources/fabric.mod.json                 — mod metadata/entrypoints
  src/main/resources/clientmod.mixins.json           — mixin registration
  src/main/java/com/example/clientmod/
    ClientModMain.java        — ModInitializer (common entrypoint)
    ClientModClient.java      — ClientModInitializer (client-only entrypoint:
                                 registers keybind, HUD callback, tick handler)
    config/ClientConfig.java  — Gson-backed persisted settings object
    config/ConfigManager.java — load/save to config/clientmod.json
    keybind/KeyBindings.java  — the "open settings" keybinding
    hud/HudRenderer.java      — draws FPS / coords / keystrokes overlay
    gui/ClientSettingsScreen.java — tabbed in-game settings screen
    mixin/TitleScreenMixin.java   — custom main-menu background + button layout
```

### 2.3 Mixin-based main menu override

`TitleScreenMixin` targets `net.minecraft.client.gui.screen.TitleScreen`:
- `@Inject` into `render(DrawContext, int, int, float)` **at HEAD**,
  cancellable — we draw our own background texture instead of letting
  vanilla render the rotating panorama, then return early from the
  vanilla panorama-specific draws.
- `@Inject` into `init()` **at TAIL** — after vanilla has added its
  buttons, we walk `this.children()`, pull out the `ClickableWidget`
  instances, and re-lay them out in a clean centered vertical stack with
  our own spacing/width, instead of vanilla's split-button grid.

This "let vanilla build the widgets, then reposition/reskin them" pattern
is deliberately chosen over rewriting `init()` from scratch: it's far more
resilient to Minecraft version bumps (you don't have to reimplement every
button's `Text`/`ClickCallback`), and it's a good template for other
screen overrides you add later.

### 2.4 HUD overlay

`HudRenderCallback.EVENT` (Fabric API) fires every frame after the vanilla
HUD renders. `HudRenderer` reads:
- FPS from `MinecraftClient.getCurrentFps()`
- Coordinates from `client.player.getX/Y/Z()`
- Keystrokes from `client.options.forwardKey/backKey/leftKey/rightKey/jumpKey.isPressed()`

Each element is independently toggleable via `ClientConfig` so the settings
screen can turn them on/off live.

### 2.5 Tabbed settings screen + keybind

- `KeyBindings.OPEN_SETTINGS` is registered via `KeyBindingHelper`
  (default: Right Shift) and polled in `ClientTickEvents.END_CLIENT_TICK`;
  when pressed (and no other screen is open) we call
  `client.setScreen(new ClientSettingsScreen(client.currentScreen))`.
- `ClientSettingsScreen` implements a minimal tab system: a row of tab
  buttons ("HUD", "Menu", "General") along the top, and each tab renders
  its own set of `ButtonWidget`/`CyclingButtonWidget` toggles bound
  directly to `ClientConfig` fields. Switching tabs just swaps which
  widgets are currently added to the screen — no external UI library
  needed.
- On close, `ConfigManager.save()` persists the config to
  `config/clientmod.json`.

### Suggested build order for Phase 2
1. Scaffold the Gradle project, confirm `./gradlew runClient` boots vanilla
   with your mod loaded (log a line from `ClientModMain`).
2. Add `ClientConfig` + `ConfigManager`, confirm it writes/reads
   `config/clientmod.json`.
3. Add the HUD overlay with hardcoded toggles set to `true`; confirm FPS/
   coords/keystrokes render.
4. Add the keybind + `ClientSettingsScreen` with one tab; wire toggles to
   `ClientConfig` and confirm the HUD reacts live.
5. Add remaining tabs, then the `TitleScreenMixin` last (mixins are the
   most version-fragile part — get everything else stable first).

---

## Prerequisites

**Launcher:** Node.js 20+, an Azure AD app registration (public client,
"Mobile and desktop applications" platform, native-client redirect URI),
and a valid Microsoft/Xbox account entitled to Minecraft to test against.

**Mod:** JDK 17+, and familiarity with `./gradlew genSources` to pull
readable Yarn-mapped sources into your IDE.

## Legal note

This project only uses Microsoft's and Mojang's own publicly documented
authentication and version-manifest APIs to launch a legitimately-owned,
unmodified game client (Phase 1) and a client-side-only Fabric mod
(Phase 2). It does not bypass licensing/entitlement checks, redistribute
Minecraft assets, or provide account-cracking/token-theft functionality.
