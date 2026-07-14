import { ChildProcess, spawn } from 'node:child_process';
import path from 'node:path';
import { LAUNCHER_NAME, LAUNCHER_VERSION } from '../constants';
import { downloadAssets, downloadClientJar, downloadLibraries } from './downloader';
import { rulesAllow } from './rules';
import { fetchVersionDetails } from './versionManifest';
import { GameArgument, LaunchOptions } from './types';

function resolveArgTemplate(template: GameArgument[] | undefined, placeholders: Record<string, string>): string[] {
  if (!template) return [];
  const out: string[] = [];

  for (const entry of template) {
    if (typeof entry === 'string') {
      out.push(substitute(entry, placeholders));
      continue;
    }
    if (!rulesAllow(entry.rules)) continue;
    const values = Array.isArray(entry.value) ? entry.value : [entry.value];
    for (const value of values) out.push(substitute(value, placeholders));
  }

  return out;
}

function substitute(template: string, placeholders: Record<string, string>): string {
  return template.replace(/\$\{(\w+)\}/g, (match, key) => placeholders[key] ?? match);
}

/**
 * Downloads everything needed for `options.versionId` (idempotent -- only
 * missing files are fetched) then spawns the JVM with the same arguments the
 * official launcher would generate.
 */
export async function prepareAndLaunch(options: LaunchOptions): Promise<ChildProcess> {
  const version = await fetchVersionDetails(options.versionId);
  const root = options.gameDirectory;

  const clientJarPath = await downloadClientJar(root, version);
  const { classpath, nativesDir } = await downloadLibraries(root, version);
  await downloadAssets(root, version);

  const fullClasspath = [...classpath, clientJarPath].join(path.delimiter);

  const placeholders: Record<string, string> = {
    auth_player_name: options.auth.username,
    version_name: version.id,
    game_directory: root,
    assets_root: path.join(root, 'assets'),
    assets_index_name: version.assetIndex.id,
    auth_uuid: options.auth.uuid,
    auth_access_token: options.auth.accessToken,
    user_type: 'msa',
    version_type: 'release',
    natives_directory: nativesDir,
    launcher_name: LAUNCHER_NAME,
    launcher_version: LAUNCHER_VERSION,
    classpath: fullClasspath,
    resolution_width: String(options.windowWidth ?? 925),
    resolution_height: String(options.windowHeight ?? 530),
  };

  const jvmArgs = version.arguments
    ? resolveArgTemplate(version.arguments.jvm, placeholders)
    : [`-Djava.library.path=${nativesDir}`, '-cp', fullClasspath];

  const gameArgs = version.arguments
    ? resolveArgTemplate(version.arguments.game, placeholders)
    : substitute(version.minecraftArguments ?? '', placeholders).split(' ');

  const jvmMemoryArgs = [`-Xmx${options.maxMemoryMb ?? 4096}M`, `-Xms${Math.min(options.maxMemoryMb ?? 4096, 1024)}M`];

  const fullArgs = [...jvmMemoryArgs, ...jvmArgs, version.mainClass, ...gameArgs];

  const child = spawn(options.javaExecutable, fullArgs, {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  return child;
}
