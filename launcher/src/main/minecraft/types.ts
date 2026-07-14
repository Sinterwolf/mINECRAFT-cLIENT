export interface VersionManifestEntry {
  id: string;
  type: 'release' | 'snapshot' | 'old_beta' | 'old_alpha';
  url: string;
  time: string;
  releaseTime: string;
}

export interface VersionManifest {
  latest: { release: string; snapshot: string };
  versions: VersionManifestEntry[];
}

export interface RuleOs {
  name?: 'windows' | 'osx' | 'linux';
  arch?: string;
}

export interface Rule {
  action: 'allow' | 'disallow';
  os?: RuleOs;
  features?: Record<string, boolean>;
}

export interface LibraryDownloadArtifact {
  path: string;
  url: string;
  sha1: string;
  size: number;
}

export interface Library {
  name: string;
  rules?: Rule[];
  downloads?: {
    artifact?: LibraryDownloadArtifact;
    classifiers?: Record<string, LibraryDownloadArtifact>;
  };
  natives?: Record<string, string>;
}

export type GameArgument = string | { rules: Rule[]; value: string | string[] };

export interface VersionDetails {
  id: string;
  mainClass: string;
  assetIndex: { id: string; url: string; sha1: string; size: number; totalSize: number };
  assets: string;
  downloads: {
    client: { url: string; sha1: string; size: number };
  };
  libraries: Library[];
  arguments?: {
    game: GameArgument[];
    jvm: GameArgument[];
  };
  // Legacy versions (pre-1.13) use a flat `minecraftArguments` string instead of `arguments`.
  minecraftArguments?: string;
  javaVersion?: { component: string; majorVersion: number };
}

export interface AssetIndex {
  objects: Record<string, { hash: string; size: number }>;
}

export interface AuthSession {
  accessToken: string;
  uuid: string;
  username: string;
}

export interface LaunchOptions {
  versionId: string;
  gameDirectory: string;
  javaExecutable: string;
  auth: AuthSession;
  maxMemoryMb?: number;
  windowWidth?: number;
  windowHeight?: number;
}
