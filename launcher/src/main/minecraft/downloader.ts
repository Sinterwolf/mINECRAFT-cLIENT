import { createWriteStream } from 'node:fs';
import { mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import extractZip from 'extract-zip';
import { rulesAllow } from './rules';
import { AssetIndex, Library, VersionDetails } from './types';

async function fileExistsWithSize(filePath: string, expectedSize?: number): Promise<boolean> {
  try {
    const info = await stat(filePath);
    return expectedSize === undefined || info.size === expectedSize;
  } catch {
    return false;
  }
}

/** Downloads a single URL to disk, skipping the request entirely if it's already cached. */
export async function downloadFile(url: string, destPath: string, expectedSize?: number): Promise<void> {
  if (await fileExistsWithSize(destPath, expectedSize)) return;

  await mkdir(path.dirname(destPath), { recursive: true });
  const response = await fetch(url);
  if (!response.ok || !response.body) {
    throw new Error(`Failed to download ${url}: ${response.status}`);
  }

  const fileStream = createWriteStream(destPath);
  // @ts-expect-error -- Node's Response.body (a web ReadableStream) is
  // compatible with pipeline via Readable.fromWeb at runtime on Node 18+.
  await pipeline(response.body, fileStream);
}

/** Downloads the version's client.jar into <root>/versions/<id>/<id>.jar. */
export async function downloadClientJar(root: string, version: VersionDetails): Promise<string> {
  const dest = path.join(root, 'versions', version.id, `${version.id}.jar`);
  await downloadFile(version.downloads.client.url, dest, version.downloads.client.size);
  return dest;
}

interface LibraryResult {
  classpath: string[];
  nativesDir: string;
}

/**
 * Downloads every library the current OS needs, plus any natives archives
 * (LWJGL etc.) which get unzipped into a per-launch natives directory the
 * JVM is pointed at via -Djava.library.path.
 */
export async function downloadLibraries(root: string, version: VersionDetails): Promise<LibraryResult> {
  const classpath: string[] = [];
  const nativesDir = path.join(root, 'versions', version.id, 'natives');
  await mkdir(nativesDir, { recursive: true });

  for (const library of version.libraries) {
    if (!rulesAllow(library.rules)) continue;

    const artifact = library.downloads?.artifact;
    if (artifact) {
      const dest = path.join(root, 'libraries', artifact.path);
      await downloadFile(artifact.url, dest, artifact.size);
      classpath.push(dest);
    }

    const nativeKey = library.natives?.[currentNativesClassifierKey()];
    const nativeArtifact = nativeKey ? library.downloads?.classifiers?.[nativeKey] : undefined;
    if (nativeArtifact) {
      const nativeJarPath = path.join(root, 'libraries', nativeArtifact.path);
      await downloadFile(nativeArtifact.url, nativeJarPath, nativeArtifact.size);
      // `dir` must be an absolute path per extract-zip's API.
      await extractZip(nativeJarPath, { dir: path.resolve(nativesDir) });
    }
  }

  return { classpath, nativesDir };
}

function currentNativesClassifierKey(): string {
  switch (process.platform) {
    case 'win32':
      return 'windows';
    case 'darwin':
      return 'osx';
    default:
      return 'linux';
  }
}

/**
 * Downloads the asset index and every asset object it references into the
 * standard <root>/assets layout. Assets are content-addressed by sha1, so
 * this is safe to re-run and only fetches what's missing.
 */
export async function downloadAssets(root: string, version: VersionDetails): Promise<void> {
  const indexDest = path.join(root, 'assets', 'indexes', `${version.assetIndex.id}.json`);
  await downloadFile(version.assetIndex.url, indexDest, version.assetIndex.size);

  const index = JSON.parse(await readFile(indexDest, 'utf-8')) as AssetIndex;

  for (const { hash, size } of Object.values(index.objects)) {
    const prefix = hash.slice(0, 2);
    const dest = path.join(root, 'assets', 'objects', prefix, hash);
    const url = `https://resources.download.minecraft.net/${prefix}/${hash}`;
    await downloadFile(url, dest, size);
  }
}
